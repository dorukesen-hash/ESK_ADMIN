"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import FormField, { inputClass } from "@/components/ui/FormField";

const schema = yup.object({
	name: yup.string().trim().required("Name is required"),
	addressLine: yup.string().trim().required("Address is required"),
	city: yup.string().trim().required("City is required"),
	state: yup
		.string()
		.trim()
		.matches(/^[A-Za-z]{2}$/, "2-letter state code (e.g. TX)")
		.required("State is required"),
	zip: yup
		.string()
		.trim()
		.matches(/^\d{5}(-\d{4})?$/, "5-digit ZIP")
		.required("ZIP is required"),
});

const EMPTY = { name: "", addressLine: "", city: "", state: "", zip: "" };

export default function ShipFromFormModal({ open, onClose, initialValues, onSubmit, isLoading }) {
	const isEdit = Boolean(initialValues);
	const {
		register,
		handleSubmit,
		reset,
		formState: { errors },
	} = useForm({ resolver: yupResolver(schema), defaultValues: EMPTY });

	useEffect(() => {
		if (open) {
			reset({
				name: initialValues?.name ?? "",
				addressLine: initialValues?.addressLine ?? "",
				city: initialValues?.city ?? "",
				state: initialValues?.state ?? "",
				zip: initialValues?.zip ?? "",
			});
		}
	}, [open, initialValues, reset]);

	return (
		<Modal open={open} onClose={onClose} title={isEdit ? "Edit ship-from address" : "New ship-from address"} maxWidth="max-w-md">
			<form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
				<FormField label="Name (e.g. Dallas warehouse)" error={errors.name}>
					<input {...register("name")} className={inputClass} autoFocus />
				</FormField>
				<FormField label="Address" error={errors.addressLine}>
					<input {...register("addressLine")} className={inputClass} />
				</FormField>
				<FormField label="City" error={errors.city}>
					<input {...register("city")} className={inputClass} />
				</FormField>
				<div className="grid grid-cols-2 gap-4">
					<FormField label="State" error={errors.state}>
						<input {...register("state")} className={inputClass} maxLength={2} />
					</FormField>
					<FormField label="ZIP" error={errors.zip}>
						<input {...register("zip")} className={inputClass} inputMode="numeric" />
					</FormField>
				</div>
				<div className="flex justify-end gap-2 pt-2">
					<Button type="button" variant="secondary" onClick={onClose}>
						Cancel
					</Button>
					<Button type="submit" isLoading={isLoading}>
						Save
					</Button>
				</div>
			</form>
		</Modal>
	);
}
