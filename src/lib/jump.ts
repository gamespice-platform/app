import { RAIL, type NavNode } from './nav'

export type JumpTarget = Pick<NavNode, 'id' | 'to' | 'label' | 'icon' | 'description'>

function flatten(nodes: NavNode[]): JumpTarget[] {
    return nodes.flatMap((node) => [
        ...(node.virtual ? [] : [node]),
        ...flatten(node.items ?? []),
    ])
}

/** Every screen the rail can reach, in rail order. */
export const JUMP_TARGETS: JumpTarget[] = flatten(RAIL)

/** Label matches first, then description matches; an empty query lists all. */
export function matchTargets(targets: JumpTarget[], query: string): JumpTarget[] {
    const q = query.trim().toLowerCase()

    if (!q) return targets

    const byLabel = targets.filter((t) => t.label.toLowerCase().includes(q))
    const rest = targets.filter(
        (t) => !byLabel.includes(t) && t.description.toLowerCase().includes(q)
    )

    return [...byLabel, ...rest]
}

/** The screen a path belongs to: the deepest target whose path leads it. */
export function screenFor(targets: JumpTarget[], pathname: string): JumpTarget | undefined {
    return targets
        .filter((t) => {
            const base = t.to.split('?')[0] ?? ''

            return base === '/'
                ? pathname === '/'
                : pathname === base || pathname.startsWith(`${base}/`)
        })
        .sort((a, b) => b.to.length - a.to.length)[0]
}
