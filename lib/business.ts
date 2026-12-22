/*
  Your business details, printed on every invoice.
  The real values live in the database (clienthub.business_profile, one row), never in this code.
  The app can only read that row. The placeholders below show only if the row is missing.
*/
export type BusinessProfile = {
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  bank_name: string | null;
  account_name: string | null;
  account_number: string | null;
  branch_code: string | null;
};

export const placeholderBusiness: BusinessProfile = {
  name: "Rob Inglis",
  address: "[Street address], [Suburb], [City], [Code]",
  phone: "[Phone number]",
  email: "[Business email]",
  bank_name: "[Bank name]",
  account_name: "Rob Inglis",
  account_number: "[000 000 0000]",
  branch_code: "[000000]",
};

/** Fixed wording on every invoice. */
export const invoiceText = {
  fraudNote:
    "Our bank details do not change by email. If you receive a message saying they have, please phone before you pay.",
  thanks: "Thank you for your business.",
};
