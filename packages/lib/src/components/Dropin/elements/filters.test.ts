import { filterPresent, filterAvailable, optionallyFilterUpiSubTxVariants } from './filters';
import { mock } from 'jest-mock-extended';
import UIElement from '../../internal/UIElement/UIElement';

describe('Elements filters', () => {
    describe('filterPresent', () => {
        test('should return true if the paymentMethod is truthy', () => {
            expect(filterPresent({})).toBe(true);
            expect(filterPresent(true)).toBe(true);
        });

        test('should return false if the paymentMethod is not truthy', () => {
            expect(filterPresent(undefined)).toBe(false);
        });
    });

    describe('filterAvailable()', () => {
        test('should return the available UIElements', async () => {
            const elements = [
                mock<UIElement>({
                    isAvailable(): Promise<void> {
                        return Promise.resolve();
                    }
                }),
                mock<UIElement>({
                    isAvailable(): Promise<void> {
                        return Promise.reject();
                    }
                }),
                mock<UIElement>({
                    isAvailable(): Promise<void> {
                        return Promise.reject();
                    }
                }),
                mock<UIElement>({
                    isAvailable(): Promise<void> {
                        return Promise.resolve();
                    }
                })
            ];

            const filteredElements = await filterAvailable(elements);

            expect(filteredElements.length).toBe(2);
            expect(filteredElements[0]).toBe(elements[0]);
            expect(filteredElements[1]).toBe(elements[3]);
        });

        test('should return empty array if no element is valid', async () => {
            const elements = [
                mock<UIElement>({
                    isAvailable(): Promise<void> {
                        return Promise.reject();
                    }
                })
            ];
            const filteredElements = await filterAvailable(elements);
            expect(filteredElements.length).toBe(0);
        });

        test('should treat always-available payment methods as available without calling isAvailable', async () => {
            const isAvailable = jest.fn(() => Promise.reject(new Error('Not available')));
            const elements = [mock<UIElement>({ type: 'paypal', isAvailable }), mock<UIElement>({ type: 'googlepay', isAvailable })];

            const filteredElements = await filterAvailable(elements);

            expect(filteredElements).toEqual([elements[0]]);
            expect(isAvailable).toHaveBeenCalledTimes(1);
        });
    });

    describe('optionallyFilterUpiSubTxVariants', () => {
        test('should filter out the other upi children pms, if the upi parent type presents', () => {
            expect(
                optionallyFilterUpiSubTxVariants([
                    { type: 'upi', name: 'UPI', _id: 'upi-id' },
                    { type: 'upi_intent', name: 'UPI Intent', _id: 'upi-intent-id' }
                ])
            ).toEqual([{ type: 'upi', name: 'UPI', _id: 'upi-id' }]);
        });

        test('should return all pms, if the upi parent type does not present', () => {
            expect(
                optionallyFilterUpiSubTxVariants([
                    { type: 'scheme', name: 'Card', _id: 'card-id' },
                    { type: 'upi_intent', name: 'UPI Intent', _id: 'upi-intent-id' },
                    { type: 'upi_collect', name: 'UPI Collect', _id: 'upi-collect-id' }
                ])
            ).toEqual([
                { type: 'scheme', name: 'Card', _id: 'card-id' },
                { type: 'upi_intent', name: 'UPI Intent', _id: 'upi-intent-id' },
                { type: 'upi_collect', name: 'UPI Collect', _id: 'upi-collect-id' }
            ]);
        });
    });
});
