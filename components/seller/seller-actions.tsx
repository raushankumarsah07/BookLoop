"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { useForm, type Path, type UseFormRegister } from "react-hook-form";

import { deleteBookListing, enableSellerRole, submitBookListing } from "@/app/actions/seller";
import { listingFormSchema, type ListingFormValues } from "@/lib/validations/books";

export function EnableSellerButton() {
  const [message, setMessage] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function onEnable() {
    setMessage("");
    setIsPending(true);
    try {
      const result = await enableSellerRole();
      setMessage(result.message);
      if (result.ok) window.location.reload();
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div>
      <button
        className="rounded-full bg-[#173c30] px-6 py-3 text-sm font-semibold text-white hover:bg-[#285440] disabled:opacity-60"
        disabled={isPending}
        onClick={onEnable}
        type="button"
      >
        {isPending ? "Setting up…" : "Become a seller"}
      </button>
      {message && <p aria-live="polite" className="mt-3 text-sm text-[#69776a]">{message}</p>}
    </div>
  );
}

export function RemoveListingButton({ bookId }: { bookId: string }) {
  const [message, setMessage] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function onRemove() {
    if (!window.confirm("Remove this pending or rejected listing?")) return;
    setMessage("");
    setIsPending(true);
    try {
      const result = await deleteBookListing(bookId);
      setMessage(result.message);
      if (result.ok) window.location.reload();
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="mt-2">
      <button
        className="text-xs font-semibold text-rose-700 underline-offset-2 hover:underline disabled:opacity-50"
        disabled={isPending}
        onClick={onRemove}
        type="button"
      >
        {isPending ? "Removing…" : "Remove listing"}
      </button>
      {message && <p aria-live="polite" className="mt-1 text-xs text-rose-700">{message}</p>}
    </div>
  );
}

export function ListingWizard({ subjects }: { subjects: string[] }) {
  const [step, setStep] = useState(0);
  const [photoError, setPhotoError] = useState("");
  const [resultMessage, setResultMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const form = useForm<ListingFormValues>({
    resolver: zodResolver(listingFormSchema),
    defaultValues: {
      title: "",
      author: "",
      subject: "",
      classLevel: "1",
      board: "CBSE",
      stateBoardName: "",
      edition: "",
      condition: "good",
      mrpRupees: "",
      priceRupees: "",
      description: "",
      recipientName: "",
      phone: "",
      line1: "",
      line2: "",
      area: "",
      city: "",
      state: "",
      postalCode: "",
    },
  });

  async function moveForward() {
    setPhotoError("");
    if (step === 0) {
      const valid = await form.trigger([
        "title",
        "author",
        "subject",
        "classLevel",
        "board",
        "stateBoardName",
        "edition",
        "condition",
        "mrpRupees",
        "priceRupees",
        "description",
      ]);
      if (valid) setStep(1);
      return;
    }

    const formElement = document.querySelector<HTMLFormElement>("#listing-wizard");
    const photoCount =
      formElement?.querySelector<HTMLInputElement>('input[name="photos"]')?.files?.length ?? 0;
    if (photoCount < 1 || photoCount > 5) {
      setPhotoError("Choose between one and five clear photos.");
      return;
    }
    setStep(2);
  }

  const onValid = async (_values: ListingFormValues, event?: React.BaseSyntheticEvent) => {
    if (!(event?.target instanceof HTMLFormElement)) return;
    const formData = new FormData(event.target);
    setResultMessage("");
    setIsPending(true);
    try {
      const result = await submitBookListing(formData);
      setResultMessage(result.message);
      setSubmitted(result.ok);
    } finally {
      setIsPending(false);
    }
  };
  const onSubmit = form.handleSubmit(onValid);

  if (submitted) {
    return (
      <div className="rounded-[1.7rem] border border-[#dce7cf] bg-[#f1f5ea] p-6 sm:p-8">
        <CheckCircle2 aria-hidden="true" className="text-[#55724e]" size={28} />
        <h3 className="mt-4 text-xl font-semibold text-[#173c30]">Your book is in the loop.</h3>
        <p className="mt-2 text-sm leading-6 text-[#68766a]">
          The listing is waiting for admin approval. We&apos;ll let you know when it is ready for students to find.
        </p>
        <button className="mt-5 rounded-full border border-[#173c30]/15 px-5 py-2.5 text-sm font-semibold text-[#173c30]" onClick={() => window.location.reload()} type="button">
          List another book
        </button>
      </div>
    );
  }

  return (
    <form
      className="rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5 shadow-sm sm:p-7"
      id="listing-wizard"
      noValidate
      onSubmit={onSubmit}
    >
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#71825c]">Step {step + 1} of 3</p>
          <h3 className="mt-1 text-xl font-semibold text-[#173c30]">
            {step === 0 ? "Book details" : step === 1 ? "Show its story" : "Pickup details"}
          </h3>
        </div>
        <div className="flex gap-1.5" aria-label={`Step ${step + 1} of 3`}>
          {[0, 1, 2].map((stepNumber) => (
            <span className={`h-1.5 w-8 rounded-full ${stepNumber <= step ? "bg-[#5f8057]" : "bg-[#e2e8da]"}`} key={stepNumber} />
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2" hidden={step !== 0}>
        <ListingField error={form.formState.errors.title?.message} label="Book title" name="title" placeholder="e.g. Mathematics Textbook" register={form.register} />
        <ListingField error={form.formState.errors.author?.message} label="Author or publisher" name="author" placeholder="e.g. NCERT" register={form.register} />
        <label className="block text-sm font-medium text-[#445248]">
          Subject
          <select className="seller-input" {...form.register("subject")}>
            <option value="">Choose a subject</option>
            {subjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}
          </select>
          <FieldError message={form.formState.errors.subject?.message} />
        </label>
        <label className="block text-sm font-medium text-[#445248]">
          Class
          <select className="seller-input" {...form.register("classLevel")}>
            {Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>Class {index + 1}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium text-[#445248]">
          Board
          <select className="seller-input" {...form.register("board")}>
            <option value="CBSE">CBSE</option>
            <option value="ICSE">ICSE</option>
            <option value="STATE">State Board</option>
          </select>
        </label>
        <ListingField error={form.formState.errors.stateBoardName?.message} label="State Board name (if relevant)" name="stateBoardName" placeholder="e.g. Karnataka" register={form.register} />
        <ListingField error={form.formState.errors.edition?.message} label="Edition / year" name="edition" placeholder="e.g. 2025 edition" register={form.register} />
        <label className="block text-sm font-medium text-[#445248]">
          Condition
          <select className="seller-input" {...form.register("condition")}>
            <option value="new_like">New-like</option>
            <option value="good">Good</option>
            <option value="fair">Fair</option>
          </select>
        </label>
        <ListingField error={form.formState.errors.mrpRupees?.message} label="MRP (₹)" name="mrpRupees" placeholder="450" register={form.register} type="number" />
        <ListingField error={form.formState.errors.priceRupees?.message} label="Your price (₹)" name="priceRupees" placeholder="220" register={form.register} type="number" />
        <label className="block text-sm font-medium text-[#445248] sm:col-span-2">
          Condition notes
          <textarea className="seller-input min-h-24 py-3" {...form.register("description")} placeholder="Mention notes, marks, or anything the next reader should know." />
          <FieldError message={form.formState.errors.description?.message} />
        </label>
      </div>

      <div hidden={step !== 1}>
        <label className="block rounded-2xl border border-dashed border-[#8da47b] bg-[#f7f9f3] p-6 text-center">
          <span className="text-sm font-semibold text-[#315542]">Choose book photos</span>
          <span className="mt-1 block text-xs text-[#778276]">JPG, PNG, or WebP · up to 5 photos · 5 MB each</span>
          <input
            accept="image/jpeg,image/png,image/webp"
            className="mt-4 block w-full text-sm text-[#68766a] file:mr-3 file:rounded-full file:border-0 file:bg-[#173c30] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white"
            multiple
            name="photos"
            onChange={() => setPhotoError("")}
            type="file"
          />
        </label>
        {photoError && <p aria-live="polite" className="mt-2 text-sm text-red-700">{photoError}</p>}
        <p className="mt-4 text-sm leading-6 text-[#718071]">
          Show the cover and a few inside pages. Clear, honest photos help students choose with confidence.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2" hidden={step !== 2}>
        <ListingField error={form.formState.errors.recipientName?.message} label="Pickup contact name" name="recipientName" placeholder="Name at pickup address" register={form.register} />
        <ListingField error={form.formState.errors.phone?.message} label="Phone (international format)" name="phone" placeholder="+919876543210" register={form.register} type="tel" />
        <ListingField error={form.formState.errors.line1?.message} label="Address line 1" name="line1" placeholder="House / apartment and street" register={form.register} />
        <ListingField error={form.formState.errors.line2?.message} label="Address line 2" name="line2" placeholder="Landmark (optional)" register={form.register} />
        <ListingField error={form.formState.errors.area?.message} label="Area" name="area" placeholder="Area or neighbourhood" register={form.register} />
        <ListingField error={form.formState.errors.city?.message} label="City" name="city" placeholder="City" register={form.register} />
        <ListingField error={form.formState.errors.state?.message} label="State" name="state" placeholder="State" register={form.register} />
        <ListingField error={form.formState.errors.postalCode?.message} inputMode="numeric" label="6-digit PIN code" name="postalCode" placeholder="560001" register={form.register} />
        <p className="text-xs leading-5 text-[#778276] sm:col-span-2">
          Your pickup address is shared only with the assigned delivery partner after an order is confirmed.
        </p>
      </div>

      {resultMessage && !submitted && (
        <p aria-live="polite" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
          {resultMessage}
        </p>
      )}

      <div className="mt-7 flex flex-wrap justify-between gap-3 border-t border-[#173c30]/10 pt-5">
        <button
          className="rounded-full border border-[#173c30]/15 px-5 py-2.5 text-sm font-semibold text-[#526254] disabled:opacity-40"
          disabled={step === 0 || isPending}
          onClick={() => setStep((current) => Math.max(0, current - 1))}
          type="button"
        >
          Back
        </button>
        {step < 2 ? (
          <button
            className="rounded-full bg-[#173c30] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#285440]"
            onClick={moveForward}
            type="button"
          >
            Continue
          </button>
        ) : (
          <button className="rounded-full bg-[#173c30] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#285440] disabled:opacity-60" disabled={isPending} type="submit">
            {isPending ? "Submitting…" : "Submit for approval"}
          </button>
        )}
      </div>
    </form>
  );
}

function ListingField({
  error,
  inputMode,
  label,
  name,
  placeholder,
  register,
  type = "text",
}: {
  error?: string;
  inputMode?: "numeric";
  label: string;
  name: Path<ListingFormValues>;
  placeholder: string;
  register: UseFormRegister<ListingFormValues>;
  type?: string;
}) {
  return (
    <label className="block text-sm font-medium text-[#445248]">
      {label}
      <input
        className="seller-input"
        inputMode={inputMode}
        placeholder={placeholder}
        type={type}
        {...register(name)}
      />
      <FieldError message={error} />
    </label>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? <span className="mt-1 block text-xs text-red-700">{message}</span> : null;
}
