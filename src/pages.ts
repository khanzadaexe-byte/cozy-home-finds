export const pages = [
	{ id: "pg_88b162c26f76", route: "/", name: "Home", type: "home" },
	{ id: "pg_dcdd30181d76", route: "/checkout/$planId", name: "Checkout", type: "checkout" },
	{ id: "pg_24275a9fb9f8", route: "/collections/$label", name: "Collections", type: "collection" },
	{ id: "pg_4095cf14d504", route: "/order-complete", name: "Order complete", type: "confirmation" },
	{ id: "pg_db15b7a497c8", route: "/about", name: "About us", type: "general" },
	{ id: "pg_22f8a70fa18c", route: "/contact", name: "Contact", type: "general" },
	{ id: "pg_778bb0d8901f", route: "/products/$slug", name: "Products", type: "product" },
	{ id: "pg_bfc47fdce384", route: "/search", name: "Search", type: "general" },
	{ id: "pg_Pq7Lm2Xc9Rt4", route: "/policies/$slug", name: "Policies", type: "general" },
];

export const funnels = [
	{
		id: "fnl_Hk4Wn8Tq2Zc6",
		name: "Cozy Home Finds store",
		pages: [
			{ page_id: "pg_778bb0d8901f", next: ["pg_dcdd30181d76"] },
			{ page_id: "pg_dcdd30181d76", next: ["pg_4095cf14d504"] },
			{ page_id: "pg_4095cf14d504", next: [] },
		],
	},
];
