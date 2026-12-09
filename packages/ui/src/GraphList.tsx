import { Icon } from './Icon';
import type { GraphEdge, GraphNode } from './graph-geometry';

/**
 * The same graph as rows (G9): icon, name, state or kind, where it leads. It is the way for a screen reader, a small screen and a
 * panel without a pointer, and it MUST exist wherever there is a canvas. Notes and slots are not rows. A press chooses a node.
 */
export function GraphList({
  label,
  nodes,
  edges,
  selected,
  onSelected,
  labels,
}: {
  label: string;
  nodes: readonly GraphNode[];
  edges: readonly GraphEdge[];
  selected: ReadonlySet<string>;
  onSelected: (next: ReadonlySet<string>) => void;
  labels: {
    /** Where a node leads, from the names of the nodes it leads to, for example `(names) => \`to ${names}\``. */
    to: (names: string) => string;
  };
}) {
  const name = (id: string) => nodes.find((node) => node.id === id)?.name ?? id;
  return (
    <ul className="ui-graph-list" aria-label={label}>
      {nodes
        .filter((node) => node.variant !== 'note' && node.variant !== 'slot')
        .map((node) => {
          const to = [
            ...new Set(
              edges.filter((edge) => edge.from[0] === node.id).map((edge) => name(edge.to[0])),
            ),
          ];
          return (
            <li key={node.id}>
              <button
                type="button"
                className="ui-graph-list-row"
                data-keeps-inspector=""
                aria-pressed={selected.has(node.id)}
                onClick={() => onSelected(new Set([node.id]))}
              >
                <Icon name={node.icon} />
                <span className="ui-graph-name">{node.name}</span>
                <span className="ui-graph-kind">{node.fault ?? node.status ?? node.kind}</span>
                <span className="ui-graph-kind">
                  {to.length > 0 ? labels.to(to.join(', ')) : ''}
                </span>
              </button>
            </li>
          );
        })}
    </ul>
  );
}
