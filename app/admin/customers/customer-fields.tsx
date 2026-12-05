import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az/directory";

const text = azDirectory.customers;

export function CustomerFields({
  customer,
}: {
  customer?: {
    name: string;
    address: string;
    phone: string | null;
    lat: number | null;
    lng: number | null;
  };
}) {
  return (
    <>
      <label>
        {text.name}
        <input name="name" required defaultValue={customer?.name} />
      </label>
      <label>
        {text.address}
        <input name="address" required defaultValue={customer?.address} />
      </label>
      <label>
        {text.phone} {az.common.optional}
        <input name="phone" type="tel" defaultValue={customer?.phone ?? ""} />
      </label>
      <label>
        {text.lat} {az.common.optional}
        <input name="lat" inputMode="decimal" defaultValue={customer?.lat ?? ""} />
      </label>
      <label>
        {text.lng} {az.common.optional}
        <input name="lng" inputMode="decimal" defaultValue={customer?.lng ?? ""} />
      </label>
    </>
  );
}
