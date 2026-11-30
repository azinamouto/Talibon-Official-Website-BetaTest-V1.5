import BarangayProfilesContent from './barangays/BarangayProfilesContent';
import type { BarangaySource } from './barangays/barangayPresentation';

export default function BarangaysView({ data }: { data: readonly BarangaySource[] }) {
  return <BarangayProfilesContent data={data} />;
}
