import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { LegalDocumentFormDialogTrigger } from '@/features/legal-documents/components/legal-document-form-dialog';
import { LegalDocumentList } from '@/features/legal-documents/components/legal-document-list';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.legalDocuments };
}

export default async function LegalDocumentsPage() {
  const access = await canAccess(PERMISSIONS.legalManage);
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={access}
      pageTitle={t.legalDocuments.title}
      pageDescription={t.legalDocuments.description}
      pageHeaderAction={<LegalDocumentFormDialogTrigger />}
    >
      <LegalDocumentList />
    </PageContainer>
  );
}
