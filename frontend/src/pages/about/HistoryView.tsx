import BriefHistoryContent, { type BriefHistoryData } from './BriefHistoryContent';

export default function HistoryView({ data }: { data: BriefHistoryData }) {
  return <BriefHistoryContent data={data} />;
}
