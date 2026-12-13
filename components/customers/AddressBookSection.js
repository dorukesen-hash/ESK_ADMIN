"use client";

import { useEffect, useState } from "react";
import { Pencil, Trash2, X, Check, Plus } from "lucide-react";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Button from "@/components/ui/Button";
import { inputClass } from "@/components/ui/FormField";
import {
	useCustomerShippingProfiles,
	useCreateShippingProfile,
	useUpdateShippingProfile,
	useDeleteShippingProfile,
} from "@/hooks/customers/useShippingProfiles";
import { notifySuccess, notifyError } from "@/lib/toast";

const FIELDS = [
	{ name: "title", label: "Label" },
	{ name: "firstline", label: "Address line 1" },
	{ name: "secondline", label: "Address line 2" },
	{ name: "city", label: "City" },
	{ name: "state", label: "State" },
	{ name: "zip", label: "ZIP code" },
	{ name: "phone", label: "Phone" },
];

const EMPTY_FORM = Object.fromEntries(FIELDS.map((f) => [f.name, ""]));

function ProfileRow({ profile, userId }) {
	const [editing, setEditing] = useState(false);
	const [form, setForm] = useState({});
	const [deleting, setDeleting] = useState(false);
	const updateProfile = useUpdateShippingProfile();
	const deleteProfile = useDeleteShippingProfile();

	useEffect(() => {
		if (editing) {
			const initial = {};
			FIELDS.forEach((f) => (initial[f.name] = profile[f.name] ?? ""));
			setForm(initial);
		}
	}, [editing, profile]);

	const handleSave = async () => {
		try {
			await updateProfile.mutateAsync({ id: profile.id, userId, ...form });
			notifySuccess("Address updated.");
			setEditing(false);
		} catch (error) {
			notifyError(error?.response?.data?.message || "Couldn't update.");
		}
	};

	const handleDelete = async () => {
		try {
			await deleteProfile.mutateAsync({ id: profile.id, userId });
			notifySuccess("Address deleted.");
			setDeleting(false);
		} catch (error) {
			notifyError(error?.response?.data?.message || "Couldn't delete.");
		}
	};

	if (editing) {
		return (
			<div className="space-y-2 border-b border-border-gray py-3">
				<div className="grid grid-cols-2 gap-2">
					{FIELDS.map((f) => (
						<input
							key={f.name}
							value={form[f.name] ?? ""}
							onChange={(e) => setForm((prev) => ({ ...prev, [f.name]: e.target.value }))}
							placeholder={f.label}
							className={`${inputClass} text-xs`}
						/>
					))}
				</div>
				<div className="flex justify-end gap-3">
					<button type="button" onClick={() => setEditing(false)} className="text-text-light hover:text-text-dark">
						<X size={16} />
					</button>
					<button
						type="button"
						onClick={handleSave}
						disabled={updateProfile.isPending}
						className="text-text-light hover:text-custom-blue"
					>
						<Check size={16} />
					</button>
				</div>
			</div>
		);
	}

	return (
		<div className="flex items-start justify-between gap-4 border-b border-border-gray py-3 text-sm">
			<div>
				<p className="font-medium text-text-dark">{profile.title || "-"}</p>
				<p className="text-text-light">
					{profile.firstline} {profile.secondline}
				</p>
				<p className="text-text-light">
					{profile.city}, {profile.state} {profile.zip}
				</p>
				{profile.phone && <p className="text-text-light">{profile.phone}</p>}
			</div>
			<div className="flex shrink-0 gap-3">
				<button type="button" onClick={() => setEditing(true)} className="text-text-light hover:text-custom-blue">
					<Pencil size={16} />
				</button>
				<button type="button" onClick={() => setDeleting(true)} className="text-text-light hover:text-red-600">
					<Trash2 size={16} />
				</button>
			</div>

			<ConfirmDialog
				open={deleting}
				onClose={() => setDeleting(false)}
				onConfirm={handleDelete}
				title="Delete address"
				description="Delete this address?"
				isLoading={deleteProfile.isPending}
			/>
		</div>
	);
}

export default function AddressBookSection({ userId }) {
	const { data: profiles = [], isLoading } = useCustomerShippingProfiles(userId);
	const createProfile = useCreateShippingProfile();
	const [adding, setAdding] = useState(false);
	const [form, setForm] = useState(EMPTY_FORM);

	const handleCreate = async () => {
		try {
			await createProfile.mutateAsync({ userId, ...form });
			notifySuccess("Address added.");
			setForm(EMPTY_FORM);
			setAdding(false);
		} catch (error) {
			notifyError(error?.response?.data?.message || "Couldn't add address.");
		}
	};

	return (
		<div>
			<div className="mb-2 flex items-center justify-between">
				<h3 className="font-medium text-text-dark">Addresses</h3>
				{!adding && (
					<Button type="button" variant="secondary" onClick={() => setAdding(true)}>
						<span className="flex items-center gap-1">
							<Plus size={16} /> New Address
						</span>
					</Button>
				)}
			</div>

			{adding && (
				<div className="mb-3 space-y-2 border border-border-gray p-3">
					<div className="grid grid-cols-2 gap-2">
						{FIELDS.map((f) => (
							<input
								key={f.name}
								value={form[f.name] ?? ""}
								onChange={(e) => setForm((prev) => ({ ...prev, [f.name]: e.target.value }))}
								placeholder={f.label}
								className={`${inputClass} text-xs`}
							/>
						))}
					</div>
					<div className="flex justify-end gap-2">
						<Button
							type="button"
							variant="secondary"
							onClick={() => {
								setAdding(false);
								setForm(EMPTY_FORM);
							}}
						>
							Cancel
						</Button>
						<Button type="button" onClick={handleCreate} isLoading={createProfile.isPending}>
							Save
						</Button>
					</div>
				</div>
			)}

			{isLoading ? (
				<p className="text-sm text-text-light">Loading…</p>
			) : profiles.length === 0 ? (
				<p className="text-sm text-text-light">No saved addresses.</p>
			) : (
				<div>
					{profiles.map((profile) => (
						<ProfileRow key={profile.id} profile={profile} userId={userId} />
					))}
				</div>
			)}
		</div>
	);
}
