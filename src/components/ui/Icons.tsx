import type { SVGProps } from "react";

function Base(props: SVGProps<SVGSVGElement>) {
	return (
		<svg
			width="20"
			height="20"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.75"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			{...props}
		/>
	);
}

export function BagIcon(props: SVGProps<SVGSVGElement>) {
	return (
		<Base {...props}>
			<path d="M6 7h12l-1 12H7L6 7Z" />
			<path d="M9 7a3 3 0 0 1 6 0" />
		</Base>
	);
}

export function SearchIcon(props: SVGProps<SVGSVGElement>) {
	return (
		<Base {...props}>
			<circle cx="11" cy="11" r="6.5" />
			<path d="m20 20-3.8-3.8" />
		</Base>
	);
}

export function MenuIcon(props: SVGProps<SVGSVGElement>) {
	return (
		<Base {...props}>
			<path d="M4 7h16M4 12h16M4 17h16" />
		</Base>
	);
}

export function CloseIcon(props: SVGProps<SVGSVGElement>) {
	return (
		<Base {...props}>
			<path d="M6 6l12 12M18 6 6 18" />
		</Base>
	);
}

export function TruckIcon(props: SVGProps<SVGSVGElement>) {
	return (
		<Base {...props}>
			<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" />
			<circle cx="7" cy="17.5" r="1.8" />
			<circle cx="17.5" cy="17.5" r="1.8" />
		</Base>
	);
}

export function HeartIcon(props: SVGProps<SVGSVGElement>) {
	return (
		<Base {...props}>
			<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
		</Base>
	);
}

export function ShieldIcon(props: SVGProps<SVGSVGElement>) {
	return (
		<Base {...props}>
			<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />
			<path d="m9 12 2 2 4-4" />
		</Base>
	);
}

export function ReturnIcon(props: SVGProps<SVGSVGElement>) {
	return (
		<Base {...props}>
			<path d="M9 14 4 9l5-5" />
			<path d="M4 9h10a6 6 0 0 1 0 12h-3" />
		</Base>
	);
}

export function SparkleIcon(props: SVGProps<SVGSVGElement>) {
	return (
		<Base {...props}>
			<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />
		</Base>
	);
}

export function CheckIcon(props: SVGProps<SVGSVGElement>) {
	return (
		<Base {...props}>
			<path d="m5 12.5 4.5 4.5L19 7.5" />
		</Base>
	);
}

export function MinusIcon(props: SVGProps<SVGSVGElement>) {
	return (
		<Base {...props}>
			<path d="M5 12h14" />
		</Base>
	);
}

export function PlusIcon(props: SVGProps<SVGSVGElement>) {
	return (
		<Base {...props}>
			<path d="M12 5v14M5 12h14" />
		</Base>
	);
}

export function ChevronIcon(props: SVGProps<SVGSVGElement>) {
	return (
		<Base {...props}>
			<path d="m9 6 6 6-6 6" />
		</Base>
	);
}
