import { z } from "zod";

const classLevels = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
] as const;

export const bookFiltersSchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    classLevel: z.enum(classLevels).optional(),
    board: z.enum(["CBSE", "ICSE", "STATE"]).optional(),
    subject: z.string().trim().max(80).optional(),
    city: z.string().trim().max(80).optional(),
    minPrice: z.coerce.number().int().min(0).max(100000).optional(),
    maxPrice: z.coerce.number().int().min(0).max(100000).optional(),
    condition: z.enum(["new_like", "good", "fair"]).optional(),
    sort: z.enum(["recent", "price-low", "price-high"]).default("recent"),
  })
  .superRefine((filters, context) => {
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      context.addIssue({
        code: "custom",
        message: "Minimum price must be less than maximum price.",
        path: ["minPrice"],
      });
    }
  });

export type BookFilters = z.infer<typeof bookFiltersSchema>;

export const listingFormSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    author: z.string().trim().min(2).max(100),
    subject: z.string().trim().min(2).max(80),
    classLevel: z.enum(classLevels),
    board: z.enum(["CBSE", "ICSE", "STATE"]),
    stateBoardName: z.string().trim().max(80),
    edition: z.string().trim().max(80),
    condition: z.enum(["new_like", "good", "fair"]),
    mrpRupees: z.string().regex(/^[1-9]\d{0,6}$/, "Enter MRP in whole rupees."),
    priceRupees: z.string().regex(/^[1-9]\d{0,6}$/, "Enter price in whole rupees."),
    description: z.string().trim().max(1000),
    recipientName: z.string().trim().min(2).max(100),
    phone: z.string().trim().regex(/^\+[1-9]\d{7,14}$/, "Use international format, e.g. +919876543210."),
    line1: z.string().trim().min(4).max(160),
    line2: z.string().trim().max(160),
    area: z.string().trim().min(2).max(80),
    city: z.string().trim().min(2).max(80),
    state: z.string().trim().min(2).max(80),
    postalCode: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit Indian PIN code."),
  })
  .superRefine((values, context) => {
    if (Number(values.priceRupees) > Number(values.mrpRupees)) {
      context.addIssue({
        code: "custom",
        message: "Selling price cannot be higher than MRP.",
        path: ["priceRupees"],
      });
    }

    if (values.board === "STATE" && !values.stateBoardName) {
      context.addIssue({
        code: "custom",
        message: "Add the State Board name.",
        path: ["stateBoardName"],
      });
    }
  });

export type ListingFormValues = z.infer<typeof listingFormSchema>;
