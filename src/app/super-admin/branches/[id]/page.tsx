import { SuperAdminSectionView } from '@/components/super-admin/SuperAdminSectionView';

export const instant = false;

export default async function BranchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <SuperAdminSectionView section="branch-detail" branchId={id} />;
}
