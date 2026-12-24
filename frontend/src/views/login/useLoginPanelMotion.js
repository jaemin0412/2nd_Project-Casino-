import { onBeforeUnmount, ref, watch } from 'vue';

export function useLoginPanelMotion() {
  const panelElement = ref(null);
  const panelContent = ref(null);
  let observer;
  const leavingControls = new WeakMap();

  function updateHeight() {
    const panel = panelElement.value;
    const content = panelContent.value;
    if (!panel || !content) return;

    const style = getComputedStyle(panel);
    const verticalSpace = ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth']
      .reduce((sum, property) => sum + (parseFloat(style[property]) || 0), 0);
    const height = Math.ceil(content.getBoundingClientRect().height + verticalSpace);
    const target = height + 'px';
    if (panel.style.height !== target) panel.style.height = target;
  }

  function stopObserver() {
    observer?.disconnect();
    observer = undefined;
  }

  watch([panelElement, panelContent], ([panel, content]) => {
    stopObserver();
    if (!panel || !content) return;

    updateHeight();
    observer = new ResizeObserver(updateHeight);
    observer.observe(content);
  }, { flush: 'post' });

  function beforeRowLeave(element) {
    const row = element.getBoundingClientRect();
    const container = element.parentElement.getBoundingClientRect();
    element.style.setProperty('--leave-top', (row.top - container.top) + 'px');
    element.style.setProperty('--leave-left', (row.left - container.left) + 'px');
    element.style.setProperty('--leave-width', row.width + 'px');

    // A fading row must no longer participate in form validation or keyboard input.
    const controls = Array.from(element.querySelectorAll('input, button, select, textarea'));
    if (element.matches('input, button, select, textarea')) controls.push(element);
    leavingControls.set(element, {
      controls: controls.map(control => [control, control.disabled]),
      inert: element.inert,
      ariaHidden: element.getAttribute('aria-hidden'),
    });
    for (const control of controls) control.disabled = true;
    element.inert = true;
    element.setAttribute('aria-hidden', 'true');
  }

  function restoreRow(element) {
    const saved = leavingControls.get(element);
    if (!saved) return;
    for (const [control, disabled] of saved.controls) control.disabled = disabled;
    element.inert = saved.inert;
    if (saved.ariaHidden === null) element.removeAttribute('aria-hidden');
    else element.setAttribute('aria-hidden', saved.ariaHidden);
    for (const property of ['--leave-top', '--leave-left', '--leave-width']) {
      element.style.removeProperty(property);
    }
    leavingControls.delete(element);
  }

  onBeforeUnmount(stopObserver);

  return { panelElement, panelContent, beforeRowLeave, restoreRow };
}
