"use client";

import { usePricingAuditLog } from "@/hooks/customers/usePricingAuditLog";

const TYPE_LABELS = {
	special_price: "Special price",
	discount_percent: "General discount",
};

const ACTION_LABELS = {
	create: "Added",
	update: "Updated",
	delete: "Removed",
};

function formatUser(user) {
	if (!user) return "Unknown";
	const name = `${user.name ?? ""} ${user.surname ?? ""}`.trim();
	return name || user.email || "Unknown";
}

function formatValue(entry, value) {
	if (value === null || value === undefined) return "empty";
	return entry.type === "discount_percent" ? `%${value}` : `$${value}`;
}

export default function PricingHistorySection({ userId }) {
	const { data: entries = [], isLoading } = usePricingAuditLog(userId);

	return (
		<div>
			<h3 className="mb-2 font-medium text-text-dark">Pricing History</h3>
			{isLoading ? (
				<p className="text-sm text-text-light">Loading…</p>
			) : entries.length === 0 ? (
				<p className="text-sm text-text-light">No results.</p>
			) : (
				<table className="w-full text-sm">
					<tbody>
						{entries.map((entry) => (
							<tr key={entry.id} className="border-b border-border-gray">
								<td className="py-2 text-text-light">
									{new Date(entry.createdAt).toLocaleString("en-US")}
								</td>
								<td className="py-2">
									{TYPE_LABELS[entry.type] ?? entry.type}
									{entry.variant && (
										<span className="text-text-light"> ({entry.variant.title})</span>
									)}
								</td>
								<td className="py-2 text-text-light">{ACTION_LABELS[entry.action] ?? entry.action}</td>
								<td className="py-2">
									<span className="text-text-light line-through">{formatValue(entry, entry.oldValue)}</span>
									{" -> "}
									<span>{formatValue(entry, entry.newValue)}</span>
								</td>
								<td className="py-2 text-right text-text-light">{formatUser(entry.actor)}</td>
							</tr>
						))}
					</tbody>
				</table>
			)}
		</div>
	);
}
