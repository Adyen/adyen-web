import initCSF from '../../src/components/internal/SecuredFields/lib/CSF';
import type { CSFCallbacksConfig, CSFSetupObject } from '../../src/components/internal/SecuredFields/lib/CSF/types';

/**
 * SecuredFields iframes never load in jsdom, so components stay in their loading state.
 * Requires `jest.mock('<path>/internal/SecuredFields/lib/CSF')` in the calling test file.
 */
function mockSecuredFieldsConfigured(): void {
    (initCSF as jest.Mock).mockImplementation(({ callbacks }: CSFSetupObject) => {
        (callbacks as CSFCallbacksConfig).onConfigSuccess?.({});
    });
}

export { mockSecuredFieldsConfigured };
