"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import SearchInput from "@/components/ui/SearchInput";
import DataTable from "@/components/ui/DataTable";
import Pagination from "@/components/ui/Pagination";
import { useCustomers, PAGE_SIZE } from "@/hooks/customers/useCustomers";

export default function CustomersPage() {
	const router = useRouter();
	const [page, setPage] = useState(0);
	const [search, setSearch] = useState("");
	const { data, isLoading, isError, refetch } = useCustomers({ page, search });

	const customers = data?.rows ?? [];
	const totalPages = data ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1;

	const handleSearch = (value) => {
		setSearch(value);
		setPage(0);
	};

	return (
		<div>
			<PageHeader title="Customers" />

			<div className="mb-4">
				<SearchInput value={search} onChange={handleSearch} placeholder="Search by name, email or phone…" />
			</div>

			<DataTable
				isLoading={isLoading}
				isError={isError}
				onRetry={() => refetch()}
				rows={customers}
				getRowId={(row) => row.id}
				emptyMessage="No customers found"
				onRowClick={(row) => router.push(`/customers/${row.id}`)}
				columns={[
					{
						key: "name",
						header: "Name",
						render: (row) => `${row.name ?? ""} ${row.surname ?? ""}`.trim() || "-",
					},
					{ key: "email", header: "Email", render: (row) => row.email ?? "-" },
					{ key: "phone", header: "Phone", render: (row) => row.phone ?? "-" },
					{ key: "city", header: "City", render: (row) => row.city ?? "-" },
					{
						key: "isActive",
						header: "Status",
						render: (row) => (
							<span className={row.isActive ? "text-custom-button-green" : "text-text-light"}>
								{row.isActive ? "Active" : "Inactive"}
							</span>
						),
					},
				]}
			/>

			<Pagination page={page + 1} totalPages={totalPages} onPageChange={(p) => setPage(p - 1)} />
		</div>
	);
}
