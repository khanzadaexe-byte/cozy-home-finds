export const BRAND = {
	name: "Cozy Home Finds",
	tagline: "#Be Tidy And Cozy!",
	logo: "https://assets-2-prod.whop.com/public/uploads/2026-12-22/20b0877c-45ef-4750-ad8e-938b094dbced/image.webp",
	heroImage:
		"https://assets-2-prod.whop.com/public/uploads/2026-12-22/163fe487-296a-4860-963a-e5c61eafae49/image.jpg",
	homeFindsImage:
		"https://assets-2-prod.whop.com/public/uploads/2026-12-22/6de14b5c-eaef-4d2e-82aa-229188ccfc7f/image.jpg",
	kitchenImage:
		"https://assets-2-prod.whop.com/public/uploads/2026-12-22/44d02124-30ab-4ff0-99b8-e0f60230dbc9/image.jpg",
	description:
		"Carefully selected home décor, kitchen accessories and everyday essentials that make your home more beautiful, tidy and cozy.",
	delivery: "Estimated delivery: 5–7 business days",
	deliveryShort: "5–7 business days",
};

// Products on the Whop account that are not part of the shop (the website's
// own placeholder product). They never appear in grids, search or by URL.
export const HIDDEN_PRODUCT_IDS: readonly string[] = ["prod_LUwZLW2N0Fe3Y"];

export type Subcategory = { slug: string; label: string };
export type Category = {
	slug: string;
	label: string;
	navLabel: string;
	blurb: string;
	subcategories: Subcategory[];
};

export const CATEGORIES: Category[] = [
	{
		slug: "home-decor",
		label: "Home Finds",
		navLabel: "Home Décor",
		blurb:
			"Soft textures, warm light and pretty pieces that turn a house into a cozy home.",
		subcategories: [
			{ slug: "decor-accents", label: "Home décor" },
			{ slug: "wall-decorations", label: "Wall decorations" },
			{ slug: "decorative-lamps", label: "Decorative lamps" },
			{ slug: "storage-organizers", label: "Storage and organizers" },
			{ slug: "bedroom-accessories", label: "Bedroom accessories" },
			{ slug: "living-room-accessories", label: "Living room accessories" },
			{ slug: "bathroom-accessories", label: "Bathroom accessories" },
			{ slug: "cozy-home-essentials", label: "Cozy home essentials" },
		],
	},
	{
		slug: "kitchen-accessories",
		label: "Kitchen Accessories",
		navLabel: "Kitchen Accessories",
		blurb:
			"Practical, good-looking kitchen helpers that keep counters tidy and cooking easy.",
		subcategories: [
			{ slug: "kitchen-organizers", label: "Kitchen organizers" },
			{ slug: "cooking-tools-utensils", label: "Cooking tools and utensils" },
			{ slug: "kitchen-storage-containers", label: "Kitchen storage containers" },
			{ slug: "dish-racks", label: "Dish racks" },
			{ slug: "kitchen-gadgets", label: "Kitchen gadgets" },
			{ slug: "cleaning-accessories", label: "Cleaning accessories" },
			{ slug: "dining-accessories", label: "Dining accessories" },
			{ slug: "food-storage", label: "Food storage products" },
		],
	},
];

// Collections the store links to by label, with the page's own heading.
export const COLLECTION_TITLES: Record<string, { title: string; blurb: string }> = {
	all: {
		title: "All Products",
		blurb: "Every cozy find in one place, from home décor to kitchen helpers.",
	},
	"best-sellers": {
		title: "Best Sellers",
		blurb: "The pieces our customers come back for again and again.",
	},
	"new-arrivals": {
		title: "New Arrivals",
		blurb: "Freshly added finds to make your home feel new again.",
	},
	featured: {
		title: "Featured",
		blurb: "Hand-picked favorites from across the store.",
	},
	...Object.fromEntries(
		CATEGORIES.map((category) => [
			category.slug,
			{ title: category.label, blurb: category.blurb },
		]),
	),
	...Object.fromEntries(
		CATEGORIES.flatMap((category) =>
			category.subcategories.map((sub) => [
				sub.slug,
				{ title: sub.label, blurb: category.blurb },
			]),
		),
	),
};

export function collectionTitle(label: string): { title: string; blurb: string } {
	return (
		COLLECTION_TITLES[label.toLowerCase()] ?? {
			title: label.replace(/-/g, " "),
			blurb: BRAND.description,
		}
	);
}

export function categoryOf(slug: string | null | undefined): Category | null {
	return CATEGORIES.find((category) => category.slug === slug) ?? null;
}

export function subcategoryLabel(slug: string | null | undefined): string | null {
	for (const category of CATEGORIES) {
		const found = category.subcategories.find((sub) => sub.slug === slug);
		if (found) return found.label;
	}
	return null;
}

export const NAV_LINKS: { label: string; href: string }[] = [
	{ label: "Home", href: "/" },
	{ label: "All Products", href: "/collections/all" },
	{ label: "Home Décor", href: "/collections/home-decor" },
	{ label: "Kitchen Accessories", href: "/collections/kitchen-accessories" },
	{ label: "Best Sellers", href: "/collections/best-sellers" },
	{ label: "New Arrivals", href: "/collections/new-arrivals" },
	{ label: "About Us", href: "/about" },
	{ label: "Contact Us", href: "/contact" },
];

export const POLICY_LINKS: { label: string; href: string }[] = [
	{ label: "Shipping & Delivery", href: "/policies/shipping-policy" },
	{ label: "Returns & Refunds", href: "/policies/refund-policy" },
	{ label: "Privacy Policy", href: "/policies/privacy-policy" },
	{ label: "Terms of Service", href: "/policies/terms-of-service" },
];

// Generic platform links until the store's own handles are added.
export const SOCIAL_LINKS: { label: string; href: string }[] = [
	{ label: "Instagram", href: "https://www.instagram.com/" },
	{ label: "Facebook", href: "https://www.facebook.com/" },
	{ label: "TikTok", href: "https://www.tiktok.com/" },
	{ label: "Pinterest", href: "https://www.pinterest.com/Cozy_home_finds67/_created/" },
];
