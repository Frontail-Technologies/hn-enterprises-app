import { Image } from 'expo-image';
import { Eye } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/AppText';

import { FileTypeIcon } from '@/components/icons/FileTypeIcon';
import { isImageFile } from '@/components/shared/EvidenceUploader';
import { resolveMediaUrl } from '@/services/uploads.service';
import { Card } from '@/components/ui/Card';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useTheme } from '@/context/ThemeContext';
import type { CustomerRecord } from '@/types/customers';
import type { EvidenceFile } from '@/types/evidence';
import { formatDate } from '@/utils/format';

export function useDocumentsPanel(customer: CustomerRecord) {
  const surveyPhotos = customer.survey.evidence ?? [];
  const giPhotos = customer.giMeasurements.evidence ?? [];
  const isolationPhotos = customer.isolationFittings.evidence ?? [];
  const fittingsPhotos = customer.fittingsAccessories?.evidence ?? [];
  const civilPhotos = customer.lmcPipelineWork.civilEvidence ?? [];
  const lmcEvidence = customer.lmcPipelineWork.pipeRecords.flatMap((pipe) => pipe.evidence);
  const meterPhotos = customer.commissioningConversion.evidence ?? [];
  const billingPhotos = customer.billingCompletion.evidence ?? [];

  const content = (
    <View style={styles.sections}>
      <MediaSection title="Survey Photos" files={surveyPhotos} uploadedOn={customer.survey.surveyDate} />
      <MediaSection title="GI Measurement Photos" files={giPhotos} uploadedOn={customer.createdDate} />
      <MediaSection title="Isolation / Regulator Photos" files={isolationPhotos} uploadedOn={customer.createdDate} />
      <MediaSection title="Fittings & Accessories Photos" files={fittingsPhotos} uploadedOn={customer.createdDate} />
      <MediaSection title="LMC Civil Work Photos" files={civilPhotos} uploadedOn={customer.createdDate} />
      <MediaSection title="LMC Pipe Evidence" files={lmcEvidence} uploadedOn={customer.createdDate} />
      <MediaSection title="Meter Photo" files={meterPhotos} uploadedOn={customer.commissioningConversion.installationDate} />
      <MediaSection title="JMR / Billing Evidence" files={billingPhotos} uploadedOn={customer.createdDate} />
      <DocumentSection customer={customer} />
    </View>
  );

  return { content, footer: undefined };
}

function MediaSection({ title, files, uploadedOn }: { title: string; files: EvidenceFile[]; uploadedOn: string }) {
  const { colors } = useTheme();
  const [previewFile, setPreviewFile] = useState<EvidenceFile | null>(null);

  return (
    <Card style={styles.mediaCard}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {title} ({files.length})
        </Text>
      </View>
      {files.length ? (
        <>
          <View style={styles.thumbnailRow}>
            {files.map((file) => (
              <Pressable
                key={file.id}
                onPress={() => setPreviewFile(file)}
                style={[styles.thumbnail, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
              >
                {isImageFile(file) && file.uri ? (
                  <Image source={{ uri: file.uri }} style={styles.thumbnailImage} contentFit="cover" />
                ) : (
                  <FileTypeIcon name={file.fileName || file.uri} mimeType={file.mimeType} size={38} />
                )}
              </Pressable>
            ))}
          </View>
          <View style={styles.uploadLine}>
            <Text style={[typography.caption, { color: colors.muted }]}>Uploaded on {formatDate(uploadedOn)}</Text>
            <View style={styles.uploadBadge}>
              <Text style={styles.uploadBadgeText}>Uploaded</Text>
            </View>
          </View>
        </>
      ) : (
        <Text style={[typography.label, { color: colors.muted }]}>No files uploaded.</Text>
      )}

      <Modal visible={Boolean(previewFile)} transparent animationType="fade" onRequestClose={() => setPreviewFile(null)}>
        <Pressable style={styles.previewBackdrop} onPress={() => setPreviewFile(null)}>
          <View style={[styles.previewCard, { backgroundColor: colors.card }]}>
            {previewFile?.uri && isImageFile(previewFile) ? (
              <Image source={{ uri: previewFile.uri }} style={styles.previewImage} contentFit="contain" />
            ) : (
              <FileTypeIcon name={previewFile?.fileName || previewFile?.uri} mimeType={previewFile?.mimeType} size={72} />
            )}
            <Text style={[styles.previewName, { color: colors.text }]} numberOfLines={1}>
              {previewFile?.fileName}
            </Text>
          </View>
        </Pressable>
      </Modal>
    </Card>
  );
}

function DocumentSection({ customer }: { customer: CustomerRecord }) {
  const { colors } = useTheme();

  return (
    <Card style={styles.mediaCard}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Documents & PDFs ({customer.documents.length})
        </Text>
      </View>
      {customer.documents.length ? (
        <View style={styles.documentList}>
          {customer.documents.map((document) => (
            <Pressable
              key={document.id}
              disabled={!document.evidence?.fileUrl && !document.evidence?.uri}
              onPress={() => {
                const url = resolveMediaUrl(document.evidence?.fileUrl) ?? document.evidence?.uri;
                if (url) void Linking.openURL(url);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Open ${document.fileName}`}
              style={({ pressed }) => [
                styles.documentRow,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                pressed && { opacity: 0.7 },
              ]}
            >
              <FileTypeIcon
                name={document.evidence?.fileName || document.fileName}
                mimeType={document.evidence?.mimeType}
                size={36}
              />
              <View style={styles.documentCopy}>
                <Text style={[styles.documentTitle, { color: colors.text }]} numberOfLines={1}>
                  {document.fileName}
                </Text>
                <Text style={[typography.caption, { color: colors.muted }]} numberOfLines={1}>
                  {[document.category, document.status, document.evidence?.uploadedOn ? formatDate(document.evidence.uploadedOn) : null]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
              {document.evidence?.fileUrl || document.evidence?.uri ? (
                <View style={[styles.previewButton, { borderColor: colors.border }]}>
                  <Eye size={15} color={colors.accent} />
                </View>
              ) : null}
            </Pressable>
          ))}
        </View>
      ) : (
        <Text style={[typography.label, { color: colors.muted }]}>No documents uploaded.</Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  sections: {
    gap: spacing.md,
  },
  mediaCard: {
    gap: spacing.sm,
    padding: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  sectionTitle: {
    ...typography.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
  },
  viewAll: {
    ...typography.caption,
    fontSize: 10,
  },
  thumbnailRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  thumbnail: {
    width: 72,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  previewBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.62)',
    padding: spacing.xl,
  },
  previewCard: {
    width: '100%',
    minHeight: 260,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    borderRadius: radius.xl,
    padding: spacing.md,
  },
  previewImage: {
    width: '100%',
    height: 320,
  },
  previewName: {
    ...typography.caption,
    textAlign: 'center',
  },
  moreOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
  },
  moreText: {
    ...typography.bodyMedium,
    color: '#FFFFFF',
    fontSize: 15,
  },
  uploadLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  uploadBadge: {
    borderRadius: radius.sm,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  uploadBadgeText: {
    ...typography.caption,
    color: '#15803D',
    fontSize: 9,
    lineHeight: 12,
  },
  documentList: {
    gap: spacing.sm,
  },
  documentRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
  },
  documentIcon: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  documentCopy: {
    flex: 1,
    gap: 1,
  },
  documentTitle: {
    ...typography.caption,
    fontSize: 11,
    lineHeight: 15,
  },
  previewButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.sm,
  },
});
