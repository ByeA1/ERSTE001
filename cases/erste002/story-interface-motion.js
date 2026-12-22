/** DOM-only presentation motion. It never extends the WebGL render loop. */
export class StoryInterfaceMotion {
  constructor(markers, sets) {
    this.markers = markers;
    this.sets = sets;
    this.annotationKey = '';
    this.captionKey = null;
    this.animations = new Map();
    this.visibility = new WeakMap();
    this.paused = false;
    this.still = false;
    markers.classList.add('model-annotations');
    for (const landmarks of Object.values(sets))
      landmarks.forEach(({node}, index) => {
        const text = document.createElement('span');
        text.className = 'marker-text';
        text.textContent = node.textContent;
        node.replaceChildren(text);
        node.style.setProperty('--marker-delay', `${index * 75}ms`);
      });
  }

  animate(node, frames, options, done) {
    this.animations.get(node)?.cancel();
    if (this.still) { done?.(); return; }
    const animation = node.animate(frames, {
      duration: 420, easing: 'cubic-bezier(.2,.75,.25,1)', ...options,
    });
    this.animations.set(node, animation);
    if (this.paused) animation.pause();
    animation.finished.then(() => {
      if (this.animations.get(node) !== animation) return;
      this.animations.delete(node);
      done?.();
    }).catch(() => {
      if (this.animations.get(node) === animation) this.animations.delete(node);
    });
  }

  reduce(still) {
    if (this.still === still) return;
    this.still = still;
    document.body.dataset.interfaceStill = String(still);
    if (still) {
      for (const animation of this.animations.values()) animation.finish();
    }
  }

  presence(node, visible) {
    if ((this.visibility.get(node) ?? !node.hidden) === visible) return;
    const interrupted = !node.hidden && this.animations.has(node)
      ? {opacity: getComputedStyle(node).opacity, translate: getComputedStyle(node).translate} : null;
    this.visibility.set(node, visible);
    node.inert = !visible;
    if (visible) {
      node.hidden = false;
      this.animate(node, [interrupted ?? {opacity: 0, translate: '0 6px'}, {opacity: 1, translate: '0 0'}]);
    } else {
      this.animate(node, [{opacity: getComputedStyle(node).opacity, translate: getComputedStyle(node).translate},
        {opacity: 0, translate: '0 -4px'}], {duration: 180}, () => { node.hidden = true; });
    }
  }

  caption(key, nodes, direct) {
    if (this.captionKey === key) return;
    this.captionKey = key;
    for (const node of nodes) this.animations.get(node)?.cancel();
    if (!key || !direct || this.still) return;
    nodes.forEach((node, index) => this.animate(node,
      [{opacity: 0, translate: '0 7px'}, {opacity: 1, translate: '0 0'}],
      {duration: 440, delay: index * 65, fill: 'backwards'}));
  }

  readout(node, text) {
    if (node.textContent === text) return;
    node.textContent = text;
    this.animate(node, [{opacity: 0, translate: '0 3px'}, {opacity: 1, translate: '0 0'}], {duration: 260});
  }

  annotations(key, name, opacity) {
    if (key !== this.annotationKey) {
      this.annotationKey = key;
      this.markers.removeAttribute('data-entering');
      this.markers.hidden = !key;
      for (const [group, landmarks] of Object.entries(this.sets))
        for (const {node} of landmarks) node.hidden = group !== name;
      if (key) {
        // Restart only on a new annotation, never on camera projection updates.
        void this.markers.offsetWidth;
        this.markers.setAttribute('data-entering', '');
      }
    }
    this.markers.style.opacity = opacity;
    return key ? this.sets[name] ?? [] : [];
  }

  pause(value) {
    if (this.paused === value) return;
    this.paused = value;
    document.body.dataset.interfacePaused = String(value);
    for (const animation of this.animations.values()) value ? animation.pause() : animation.play();
  }

  dispose() {
    for (const animation of this.animations.values()) animation.cancel();
    this.animations.clear();
  }
}
