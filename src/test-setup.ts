import '@testing-library/jest-dom/vitest';

// jsdom does not implement <dialog> modals yet; mirror what the browser does with the `open` attribute.
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
};
