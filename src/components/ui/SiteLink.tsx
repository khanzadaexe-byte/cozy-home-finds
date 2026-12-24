import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

type SiteLinkProps = {
	href: string;
	className?: string;
	activeClassName?: string;
	onClick?: () => void;
	children: ReactNode;
};

// Store links are kept as plain paths in `src/lib/brand.ts`; this maps each to
// its typed route so navigation stays client-side.
export function SiteLink({
	href,
	className,
	activeClassName,
	onClick,
	children,
}: SiteLinkProps) {
	const shared = {
		className,
		onClick,
		activeProps: activeClassName ? { className: activeClassName } : undefined,
		activeOptions: { exact: true },
	};
	const collection = href.match(/^\/collections\/([^/?#]+)$/);
	if (collection) {
		return (
			<Link to="/collections/$label" params={{ label: collection[1] }} {...shared}>
				{children}
			</Link>
		);
	}
	const policy = href.match(/^\/policies\/([^/?#]+)$/);
	if (policy) {
		return (
			<Link to="/policies/$slug" params={{ slug: policy[1] }} {...shared}>
				{children}
			</Link>
		);
	}
	return (
		<Link to={href as "/"} {...shared}>
			{children}
		</Link>
	);
}
