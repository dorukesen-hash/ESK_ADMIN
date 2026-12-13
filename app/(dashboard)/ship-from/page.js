"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import DataTable from "@/components/ui/DataTable";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import ShipFromFormModal from "@/components/fulfillment/ShipFromFormModal";
import {
	useShipFromAddresses,
	useCreateShipFrom,
	useUpdateShipFrom,
	useSetDefaultShipFrom,
	useDeleteShipFrom,
} from "@/hooks/fulfillment/useShipFromAddresses";
import { notifySuccess, notifyError } from "@/lib/toast";

export default function ShipFromPage() {
	const [formOpen, setFormOpen] = useState(false);
	const [editing, setEditing] = useState(null);
	const [deleting, setDeleting] = useState(null);

	const { data: addresses = [], isLoading } = useShipFromAddresses();
	const createAddress = useCreateShipFrom();
	const updateAddress = useUpdateShipFrom();
	const setDefault = useSetDefaultShipFrom();
	const deleteAddress = useDeleteShipFrom();

	const openForm = (address) => {
		setEditing(address);
		setFormOpen(true);
	};

	const run = async (action, successMessage, after) => {
		try {
			await action();
			notifySuccess(successMessage);
			after?.();
		} catch (error) {
			notifyError(error?.response?.data?.message || "Something went wrong.");
		}
	};

	const handleSubmit = (values) =>
		run(
			() => (editing ? updateAddress.mutateAsync({ id: editing.id, ...values }) : createAddress.mutateAsync(values)),
			editing ? "Ship-from address updated." : "Ship-from address added.",
			() => setFormOpen(false)
		);

	return (
		<div>
			<PageHeader
				title="Ship-from Addresses"
				action={
					<Button onClick={() => openForm(null)}>
						<span className="flex items-center gap-1">
							<Plus size={16} /> New address
						</span>
					</Button>
				}
			/>
			<p className="mb-4 text-sm text-text-light">
				Shipping rates are calculated from the &quot;Active&quot; address. To switch, click &quot;Make
				active&quot; on a row. The change applies from the next rate quote.
			</p>

			<DataTable
				isLoading={isLoading}
				rows={addresses}
				getRowId={(row) => row.id}
				emptyMessage="No ship-from addresses saved. Rates use the built-in default address."
				columns={[
					{ key: "name", header: "Name" },
					{
						key: "address",
						header: "Address",
						render: (row) => `${row.addressLine}, ${row.city}, ${row.state} ${row.zip}`,
					},
					{
						key: "isDefault",
						header: "Status",
						render: (row) =>
							row.isDefault ? (
								<span className="rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">
									Active
								</span>
							) : (
								<button
									type="button"
									disabled={setDefault.isPending}
									onClick={() => run(() => setDefault.mutateAsync(row.id), `"${row.name}" is now the active ship-from address.`)}
									className="rounded-full border border-custom-blue px-2 py-1 text-xs font-semibold text-custom-blue hover:bg-custom-blue hover:text-white disabled:opacity-50"
								>
									Make active
								</button>
							),
					},
				]}
				actions={(row) => (
					<div className="flex justify-end gap-3">
						<button
							type="button"
							aria-label={`Edit address ${row.name}`}
							onClick={() => openForm(row)}
							className="text-text-light hover:text-custom-blue"
						>
							<Pencil size={16} />
						</button>
						<button
							type="button"
							aria-label={`Delete address ${row.name}`}
							onClick={() => setDeleting(row)}
							className="text-text-light hover:text-red-600"
						>
							<Trash2 size={16} />
						</button>
					</div>
				)}
			/>

			<ShipFromFormModal
				open={formOpen}
				onClose={() => setFormOpen(false)}
				initialValues={editing}
				onSubmit={handleSubmit}
				isLoading={createAddress.isPending || updateAddress.isPending}
			/>

			<ConfirmDialog
				open={Boolean(deleting)}
				onClose={() => setDeleting(null)}
				onConfirm={() => run(() => deleteAddress.mutateAsync(deleting.id), "Ship-from address deleted.", () => setDeleting(null))}
				title="Delete ship-from address"
				description={`Are you sure you want to delete the address "${deleting?.name}"?`}
				isLoading={deleteAddress.isPending}
			/>
		</div>
	);
}
