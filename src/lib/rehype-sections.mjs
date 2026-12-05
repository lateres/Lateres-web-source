/*
  Wraps every `## Heading` and everything below it (until the next `##`) in
  <section class="md-section">. Pages can then style each section as a card or panel,
  so editors only need to write normal markdown headings.
*/
export default function rehypeSections() {
  return (tree) => {
    const isH2 = (n) => n.type === 'element' && n.tagName === 'h2';
    if (!tree.children.some(isH2)) return;
    const out = [];
    let current = null;
    for (const node of tree.children) {
      if (isH2(node)) {
        current = { type: 'element', tagName: 'section', properties: { className: ['md-section'] }, children: [] };
        out.push(current);
      }
      if (current) current.children.push(node);
      else out.push(node);
    }
    tree.children = out;
  };
}
