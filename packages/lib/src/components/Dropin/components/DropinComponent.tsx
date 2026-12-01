import { Component, Fragment, h } from 'preact';
import PaymentMethodList from './PaymentMethod/PaymentMethodList';
import Status from './status';
import getOrderStatus from '../../../core/Services/order-status';
import './DropinComponent.scss';
import { sanitizeOrder } from '../../internal/UIElement/utils';
import type { PaymentAmount } from '../../../types/global-types';
import AdyenCheckoutError from '../../../core/Errors/AdyenCheckoutError';
import Button from '../../internal/Button';
import type {
    DropinComponentProps,
    DropinComponentState,
    DropinStatus,
    DropinStatusProps,
    onOrderCancelData,
    onOrderCancelInternalCallback,
    PaymentMethodDisplayMode
} from '../types';
import splitPaymentMethods from '../elements/splitPaymentMethods';
import { createAvailablePaymentsList, createUnavailablePaymentsList, type PaymentMethodDisplayModeEntry } from '../utils/paymentMethodsAnalytics';
import UIElement from '../../internal/UIElement';
import { AnalyticsInfoEvent, InfoEventType, UiTarget } from '../../../core/Analytics/events/AnalyticsInfoEvent';
import { DropinSuccessState } from './DropinSuccessState';
import { WebMCPActiveContext } from '../../../core/Context/WebMCPProvider';
import { SelectPaymentMethodTool } from '../Dropin.webMCP';

export class DropinComponent extends Component<DropinComponentProps, DropinComponentState> {
    public state: DropinComponentState = {
        elements: [],
        fastlanePaymentElement: [],
        instantPaymentElements: [],
        storedPaymentElements: [],
        orderStatus: null,
        isDisabling: false,
        status: { type: 'loading', props: undefined },
        activePaymentMethod: null,
        cachedPaymentMethods: {},
        showDefaultPaymentMethodList: true
    };

    componentDidMount() {
        this.prepareDropinData();
    }

    public prepareDropinData = () => {
        const { order, clientKey, loadingContext } = this.props;
        const [storedElementsPromises, elementsPromises, instantPaymentsPromises, fastlanePaymentElementPromise] = this.props.onCreateElements();
        const orderStatusPromise = order ? getOrderStatus({ clientKey, loadingContext }, order) : null;

        void Promise.all([storedElementsPromises, elementsPromises, instantPaymentsPromises, fastlanePaymentElementPromise, orderStatusPromise])
            .then(([storedPaymentElements, elements, instantPaymentElements, fastlanePaymentElement, orderStatus]) => {
                this.setState({
                    orderStatus,
                    elements,
                    instantPaymentElements,
                    storedPaymentElements,
                    fastlanePaymentElement,
                    showDefaultPaymentMethodList: fastlanePaymentElement.length === 0
                });
                this.setStatus('ready');

                this.props.onElementsCreated([...instantPaymentElements, ...storedPaymentElements, ...elements, ...fastlanePaymentElement]);

                this.reportPaymentMethodList({
                    fastlane: fastlanePaymentElement,
                    instant: instantPaymentElements,
                    stored: storedPaymentElements,
                    regular: elements
                });
            })
            .catch(() => {
                this.setStatus('error');
            });

        this.onOrderCancel = this.getOnOrderCancel();
    };

    /**
     * Builds and sends the payment list displayed analytics event.
     */
    private reportPaymentMethodList = (availableElementsByDisplayMode: Record<PaymentMethodDisplayMode, UIElement[]>): void => {
        try {
            const { paymentMethods, storedPaymentMethods, instantPaymentMethods, fastlanePaymentMethod } = splitPaymentMethods(
                this.props.core.paymentMethodsResponse,
                this.props.instantPaymentTypes ?? []
            );

            const paymentMethodDisplayModes: PaymentMethodDisplayModeEntry[] = [
                { displayMode: 'fastlane', paymentMethods: fastlanePaymentMethod ? [fastlanePaymentMethod] : [] },
                { displayMode: 'instant', paymentMethods: instantPaymentMethods },
                { displayMode: 'stored', paymentMethods: storedPaymentMethods },
                { displayMode: 'regular', paymentMethods: paymentMethods }
            ];

            const availablePaymentMethods = createAvailablePaymentsList(
                paymentMethodDisplayModes.map(e => e.displayMode),
                availableElementsByDisplayMode,
                this.props.core
            );

            const unavailablePaymentMethods = createUnavailablePaymentsList(paymentMethodDisplayModes, availableElementsByDisplayMode);

            const dropinPaymentListDisplayedEvent = new AnalyticsInfoEvent({
                type: InfoEventType.PaymentListDisplayed,
                component: 'dropin',
                availablePaymentMethods,
                unavailablePaymentMethods
            });
            this.props.core.modules.analytics.sendAnalytics(dropinPaymentListDisplayedEvent);
        } catch (error) {
            console.warn('Drop-in: failed to report payment method list analytics', error);
        }
    };

    /**
     * Payment methods that the `select_payment_method` WebMCP tool can select
     */
    private readonly getSelectablePaymentMethods = (): UIElement[] => [...this.state.storedPaymentElements, ...this.state.elements];

    private readonly handleWebMCPSelectPaymentMethod = (paymentMethod: UIElement): void => {
        this.setState({ showDefaultPaymentMethodList: true });
        this.handleOnSelectPaymentMethod(paymentMethod);
    };

    public setStatus = (status: DropinStatus['type'], props: DropinStatusProps = {}) => {
        this.setState({ status: { type: status, props } });
    };

    private setActivePaymentMethod = (paymentMethod: UIElement): void => {
        if (paymentMethod === this.state.activePaymentMethod) {
            return;
        }

        this.setState(prevState => ({
            activePaymentMethod: paymentMethod,
            cachedPaymentMethods: { ...prevState.cachedPaymentMethods, [paymentMethod._id]: true }
        }));

        if (this.state.cachedPaymentMethods[paymentMethod._id]) {
            paymentMethod.activate();
        }
    };

    componentDidUpdate(prevProps, prevState) {
        if (prevState.status.type !== this.state.status.type && this.state.activePaymentMethod) {
            // @ts-ignore TODO: Drop-in has its own 'status' values ('custom' for ex) which differs from regular UIElementStatus. Need to investigate best way to define/use this status variable
            this.state.activePaymentMethod.setStatus(this.state.status.type);
        }

        if (this.state.status.type === 'ready' && prevState.status.type !== 'ready' && this.props.onReady) {
            this.props.onReady();
        }
    }

    private handleOnSelectPaymentMethod = paymentMethod => {
        const { activePaymentMethod } = this.state;

        this.setActivePaymentMethod(paymentMethod);

        if ((activePaymentMethod && activePaymentMethod._id !== paymentMethod._id) || !activePaymentMethod) {
            this.props.onSelect?.(paymentMethod);
        }
    };

    private handleDisableStoredPaymentMethod = storedPaymentMethod => {
        const { onDisableStoredPaymentMethod } = this.props;
        if (!onDisableStoredPaymentMethod) return;
        this.setState({ isDisabling: true });

        new Promise((resolve, reject) => onDisableStoredPaymentMethod(storedPaymentMethod.props.storedPaymentMethodId, resolve, reject))
            .then(() => {
                this.setState(prevState => ({
                    storedPaymentElements: prevState.storedPaymentElements.filter(pm => pm._id !== storedPaymentMethod._id)
                }));
                this.setState({ isDisabling: false });
            })
            .catch(() => {
                this.setState({ isDisabling: false });
            });
    };

    private readonly onShowDefaultPaymentMethodListClick = () => {
        this.setState({
            showDefaultPaymentMethodList: true
        });

        const event = new AnalyticsInfoEvent({
            type: InfoEventType.clicked,
            target: UiTarget.otherPaymentMethodButton,
            component: 'dropin'
        });

        this.props.modules?.analytics?.sendAnalytics(event);
    };

    closeActivePaymentMethod() {
        this.setState({ activePaymentMethod: null });
    }

    /**
     * getOnOrderCancel decides which onOrderCancel logic should be used, manual or sessions
     */
    private readonly getOnOrderCancel = (): ((data: onOrderCancelData) => void) | null => {
        const { onOrderCancel, session } = this.props;
        if (onOrderCancel) {
            return (data: onOrderCancelData) => {
                const order = sanitizeOrder(data.order);
                if (!order) return;
                new Promise<{ amount: PaymentAmount }>((resolve, reject) => {
                    onOrderCancel({ order }, { resolve, reject });
                })
                    // @ts-ignore - handleAdvanceFlowPaymentMethodsUpdate is protected but we need to call it from here
                    .then(({ amount }) => this.props.elementRef?.handleAdvanceFlowPaymentMethodsUpdate(null, amount))
                    .catch(error => {
                        throw new AdyenCheckoutError('NETWORK_ERROR', error);
                    });
            };
        }
        if (session) {
            return (data: onOrderCancelData) =>
                void session
                    .cancelOrder(data)
                    .then(() => this.props.core.update({ order: undefined }))
                    .catch(error => {
                        console.error(error);
                        this.setStatus(error?.message || 'error');
                    });
        }
        return null;
    };

    private onOrderCancel: onOrderCancelInternalCallback;

    /**
     * Nothing Drop-in renders may register WebMCP tools, except the selected payment method (see PaymentMethodItem).
     * Drop-in's own `select_payment_method` tool only exists while the payment method list can be used.
     */
    render() {
        return (
            <Fragment>
                {this.state.status.type === 'ready' && (
                    <SelectPaymentMethodTool getPaymentMethods={this.getSelectablePaymentMethods} onSelect={this.handleWebMCPSelectPaymentMethod} />
                )}
                <WebMCPActiveContext.Provider value={false}>{this.renderContent()}</WebMCPActiveContext.Provider>
            </Fragment>
        );
    }

    private renderContent() {
        const {
            elements,
            fastlanePaymentElement,
            instantPaymentElements,
            storedPaymentElements,
            status,
            activePaymentMethod,
            showDefaultPaymentMethodList
        } = this.state;

        const isLoading = status.type === 'loading';
        const isRedirecting = status.type === 'redirect';
        const hasPaymentMethodsToBeDisplayed = !!(elements?.length || instantPaymentElements?.length || storedPaymentElements?.length);

        switch (status.type) {
            case 'success':
                return <DropinSuccessState message={status.props?.message} />;

            case 'error':
                return <Status.Error message={status.props?.message} />;

            case 'custom':
                return status.props?.component?.render();

            default:
                return (
                    <div className={`adyen-checkout__dropin adyen-checkout__dropin--${status.type}`}>
                        {isRedirecting && status.props?.component?.render()}
                        {isLoading && status.props?.component?.render()}

                        {!showDefaultPaymentMethodList && (
                            <Fragment>
                                <PaymentMethodList
                                    isLoading={isLoading}
                                    paymentMethods={fastlanePaymentElement}
                                    activePaymentMethod={activePaymentMethod}
                                    onSelect={this.handleOnSelectPaymentMethod}
                                    openFirstPaymentMethod
                                    showRadioButton={this.props.showRadioButton}
                                />

                                {hasPaymentMethodsToBeDisplayed && (
                                    <Button
                                        classNameModifiers={['dropin-show-paymentmethods']}
                                        variant="link"
                                        inline
                                        label="Other payment methods"
                                        onClick={this.onShowDefaultPaymentMethodListClick}
                                    />
                                )}
                            </Fragment>
                        )}

                        {hasPaymentMethodsToBeDisplayed && showDefaultPaymentMethodList && (
                            <PaymentMethodList
                                isLoading={isLoading || isRedirecting}
                                isDisablingPaymentMethod={this.state.isDisabling}
                                paymentMethods={elements}
                                instantPaymentMethods={instantPaymentElements}
                                storedPaymentMethods={storedPaymentElements}
                                activePaymentMethod={activePaymentMethod}
                                order={this.props.order}
                                orderStatus={this.state.orderStatus}
                                onOrderCancel={this.onOrderCancel}
                                onSelect={this.handleOnSelectPaymentMethod}
                                openPaymentMethod={this.props.openPaymentMethod}
                                openFirstPaymentMethod={this.props.openFirstPaymentMethod}
                                openFirstStoredPaymentMethod={this.props.openFirstStoredPaymentMethod}
                                onDisableStoredPaymentMethod={this.handleDisableStoredPaymentMethod}
                                showRemovePaymentMethodButton={this.props.showRemovePaymentMethodButton}
                                showRadioButton={this.props.showRadioButton}
                            />
                        )}
                    </div>
                );
        }
    }
}

export default DropinComponent;
