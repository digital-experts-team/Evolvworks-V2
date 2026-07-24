export const showToast = (message: string, duration = 3000) => {
  const event = new CustomEvent('show-toast', { detail: { message, duration } });
  window.dispatchEvent(event);
};
