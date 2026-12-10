/*
  Opens links to other sites in a new tab, like the external links elsewhere on the site
  (menu, footer, Instagram button). Applies to every link written in the markdown content,
  so editors do not need to do anything special.
*/
export default function rehypeExternalLinks() {
  const visit = (node) => {
    if (node.type === 'element' && node.tagName === 'a') {
      const href = String(node.properties?.href ?? '');
      if (/^https?:\/\//.test(href)) {
        node.properties.target = '_blank';
        node.properties.rel = ['noopener'];
      }
    }
    node.children?.forEach(visit);
  };
  return (tree) => visit(tree);
}
