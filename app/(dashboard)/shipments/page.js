"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import SearchInput from "@/components/ui/SearchInput";
import DataTable from "@/components/ui/DataTable";
import Pagination from "@/components/ui/Pagination";
import { selectClass } from "@/components/ui/FormField";
import ShipmentDetailModal from "@/components/fulfillment/ShipmentDetailModal";
import { useShipments, PAGE_SIZE } from "@/hooks/fulfillment/useShipments";

export default function ShipmentsPage() {
	const [page, setPage] = useState(0);
	const [search, setSearch] = useState("");
	const [searchType, setSearchType] = useState("name");
	const [selectedShipmentId, setSelectedShipmentId] = useState(null);

	const { data, isLoading } = useShipments({ page, search, searchType });
	const shipments = data?.rows ?? [];
	const totalPages = data ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1;

	const handleSearch = (value) => {
		setSearch(value);
		setPage(0);
	};

	return (
		<div>
			<PageHeader title="Shipments" />

			<div className="mb-4 flex flex-wrap items-center gap-3">
				<SearchInput value={search} onChange={handleSearch} placeholder="Search…" />
				<select
					value={searchType}
					onChange={(e) => {
						setSearchType(e.target.value);
						setPage(0);
					}}
					className={`${selectClass} max-w-[10rem]`}
				>
					<option value="name">Recipient</option>
					<option value="trackingnumber">Tracking number</option>
				</select>
			</div>

			<DataTable
				isLoading={isLoading}
				rows={shipments}
				getRowId={(row) => row.id}
				emptyMessage="No shipments found"
				columns={[
					{
						key: "orderNumber",
						header: "Order no.",
						render: (row) => (row.orders?.[0] ? `#${row.orders[0].orderNumber}` : "-"),
					},
					{
						key: "name",
						header: "Recipient",
						render: (row) => row.name || row.orders?.[0]?.name || "-",
					},
					{ key: "carrier", header: "Carrier", render: (row) => row.carrier?.name ?? "-" },
					{ key: "tracking", header: "Tracking number", render: (row) => row.tracking ?? "-" },
					{
						key: "note",
						header: "Note",
						render: (row) => row.extra_informations?.adminNote || "-",
					},
				]}
				actions={(row) => (
					<button
						type="button"
						onClick={() => setSelectedShipmentId(row.id)}
						aria-label="View shipment"
						className="text-text-light hover:text-custom-blue"
					>
						<Eye size={16} />
					</button>
				)}
			/>

			<Pagination page={page + 1} totalPages={totalPages} onPageChange={(p) => setPage(p - 1)} />

			<ShipmentDetailModal shipmentId={selectedShipmentId} onClose={() => setSelectedShipmentId(null)} />
		</div>
	);
}
