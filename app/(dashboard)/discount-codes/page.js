"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import DataTable from "@/components/ui/DataTable";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import DiscountCodeFormModal from "@/components/discountCodes/DiscountCodeFormModal";
import {
	useDiscountCodes,
	useCreateDiscountCode,
	useUpdateDiscountCode,
	useDeleteDiscountCode,
} from "@/hooks/discountCodes/useDiscountCodes";
import { notifySuccess, notifyError } from "@/lib/toast";

export default function DiscountCodesPage() {
	const [formOpen, setFormOpen] = useState(false);
	const [editingItem, setEditingItem] = useState(null);
	const [deletingItem, setDeletingItem] = useState(null);

	const { data: codes = [], isLoading } = useDiscountCodes();
	const createItem = useCreateDiscountCode();
	const updateItem = useUpdateDiscountCode();
	const deleteItem = useDeleteDiscountCode();

	const openCreate = () => {
		setEditingItem(null);
		setFormOpen(true);
	};

	const openEdit = (item) => {
		setEditingItem(item);
		setFormOpen(true);
	};

	const handleSubmit = async (values) => {
		try {
			if (editingItem) {
				await updateItem.mutateAsync({ id: editingItem.id, ...values });
				notifySuccess("Updated.");
			} else {
				await createItem.mutateAsync(values);
				notifySuccess("Added.");
			}
			setFormOpen(false);
		} catch (error) {
			notifyError(error?.response?.data?.message || "Something went wrong.");
		}
	};

	const handleDelete = async () => {
		try {
			await deleteItem.mutateAsync(deletingItem.id);
			notifySuccess("Deleted.");
			setDeletingItem(null);
		} catch (error) {
			notifyError(error?.response?.data?.message || "Couldn't delete.");
		}
	};

	return (
		<div>
			<PageHeader
				title="Discount Codes"
				action={
					<Button onClick={openCreate}>
						<span className="flex items-center gap-1">
							<Plus size={16} /> New Discount Code
						</span>
					</Button>
				}
			/>

			<DataTable
				isLoading={isLoading}
				rows={codes}
				getRowId={(row) => row.id}
				emptyMessage="No discount codes found"
				columns={[
					{ key: "code", header: "Code" },
					{
						key: "value",
						header: "Discount",
						render: (row) => (row.type === "fixed" ? `$${row.value}` : `%${row.value}`),
					},
					{
						key: "usage",
						header: "Usage",
						render: (row) => `${row.timesUsed}${row.maxUses != null ? ` / ${row.maxUses}` : ""}`,
					},
					{
						key: "firstOrderOnly",
						header: "Automatic (first order)",
						render: (row) => (row.firstOrderOnly ? "Yes" : "-"),
					},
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
				actions={(row) => (
					<div className="flex justify-end gap-3">
						<button type="button" onClick={() => openEdit(row)} className="text-text-light hover:text-custom-blue">
							<Pencil size={16} />
						</button>
						<button
							type="button"
							onClick={() => setDeletingItem(row)}
							className="text-text-light hover:text-red-600"
						>
							<Trash2 size={16} />
						</button>
					</div>
				)}
			/>

			<DiscountCodeFormModal
				open={formOpen}
				onClose={() => setFormOpen(false)}
				initialValues={editingItem}
				onSubmit={handleSubmit}
				isLoading={createItem.isPending || updateItem.isPending}
			/>

			<ConfirmDialog
				open={Boolean(deletingItem)}
				onClose={() => setDeletingItem(null)}
				onConfirm={handleDelete}
				title="Delete discount code"
				description="Delete this discount code?"
				isLoading={deleteItem.isPending}
			/>
		</div>
	);
}
