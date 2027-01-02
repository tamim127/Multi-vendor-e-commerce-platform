/**
 * SQL conditions for what shoppers may see and buy. Arguments are table aliases
 * written in code, never user input.
 */
export function visibleProductSql(productAlias: string): string {
  return `${productAlias}.is_active = true AND ${productAlias}.moderation_status = 'approved'`;
}

export function approvedSellerSql(offerAlias: string): string {
  return `EXISTS (SELECT 1 FROM sellers vs WHERE vs.id = ${offerAlias}.seller_id AND vs.status = 'approved')`;
}
