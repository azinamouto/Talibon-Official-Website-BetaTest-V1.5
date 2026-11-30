import BriefProfileContent from './BriefProfileContent';

export default function ProfileView({ data }: { data: { content: string } }) {
  return <BriefProfileContent data={data} />;
}
