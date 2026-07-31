import { File } from 'expo-file-system';
import { ImagePickerAsset } from 'expo-image-picker';

import { MediaAsset } from '../types';
import { requireSupabase } from './supabaseClient';

const STANDARD_UPLOAD_LIMIT = 6 * 1024 * 1024;

export interface UploadMediaOptions {
  bucket: 'avatars' | 'family-media';
  familyId?: string;
  memberId?: string;
  entityType?: 'profile' | 'member' | 'album' | 'event' | 'post' | 'family_dashboard';
  entityId?: string;
  caption?: string;
}

function extensionFor(asset: ImagePickerAsset) {
  const fileExtension = asset.fileName?.split('.').pop()?.toLowerCase();
  if (fileExtension && /^[a-z0-9]+$/.test(fileExtension)) {
    return fileExtension;
  }
  const mimeExtension = asset.mimeType?.split('/').pop()?.toLowerCase();
  return mimeExtension?.replace('jpeg', 'jpg') || 'bin';
}

export const mediaUploadService = {
  async uploadToStorage(
    asset: ImagePickerAsset,
    options: UploadMediaOptions,
  ): Promise<MediaAsset> {
    if (asset.fileSize && asset.fileSize > STANDARD_UPLOAD_LIMIT) {
      throw new Error(
        'Tệp lớn hơn 6 MB. Hãy nén tệp hoặc cấu hình TUS Resumable Upload.',
      );
    }
    if (options.bucket === 'family-media' && !options.familyId) {
      throw new Error('Thiếu mã gia phả cho tệp hoạt động.');
    }

    const client = requireSupabase();
    const { data: userData, error: userError } = await client.auth.getUser();
    if (userError) throw userError;
    if (!userData.user) throw new Error('AUTH_REQUIRED');

    const file = new File(asset.uri);
    const arrayBuffer = await file.arrayBuffer();
    if (arrayBuffer.byteLength > STANDARD_UPLOAD_LIMIT) {
      throw new Error(
        'Tệp lớn hơn 6 MB. Hãy nén tệp hoặc cấu hình TUS Resumable Upload.',
      );
    }

    const extension = extensionFor(asset);
    const fileName = `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 10)}.${extension}`;
    const path =
      options.bucket === 'avatars'
        ? `${userData.user.id}/${fileName}`
        : `${options.familyId}/${userData.user.id}/${fileName}`;
    const mimeType =
      asset.mimeType ??
      (asset.type === 'video' ? 'video/mp4' : 'image/jpeg');

    const { error: uploadError } = await client.storage
      .from(options.bucket)
      .upload(path, arrayBuffer, {
        cacheControl: '31536000',
        contentType: mimeType,
        upsert: false,
      });
    if (uploadError) throw uploadError;

    const { data: publicUrlData } = client.storage
      .from(options.bucket)
      .getPublicUrl(path);
    const publicUrl = publicUrlData.publicUrl;
    const { data: mediaRow, error: mediaError } = await client
      .from('media_assets')
      .insert({
        family_id: options.familyId ?? null,
        owner_id: userData.user.id,
        member_id: options.memberId ?? null,
        storage_bucket: options.bucket,
        storage_path: path,
        kind: asset.type === 'video' ? 'video' : 'image',
        mime_type: mimeType,
        size_bytes: asset.fileSize ?? arrayBuffer.byteLength,
        public_url: publicUrl,
        entity_type: options.entityType ?? null,
        entity_id: options.entityId ?? null,
        caption: options.caption ?? '',
      })
      .select('*')
      .single();

    if (mediaError) {
      await client.storage.from(options.bucket).remove([path]);
      throw mediaError;
    }

    return {
      id: mediaRow.id,
      familyId: mediaRow.family_id ?? undefined,
      ownerId: mediaRow.owner_id,
      memberId: mediaRow.member_id ?? undefined,
      bucket: mediaRow.storage_bucket,
      path: mediaRow.storage_path,
      kind: mediaRow.kind,
      mimeType: mediaRow.mime_type,
      sizeBytes: mediaRow.size_bytes ?? undefined,
      publicUrl: mediaRow.public_url,
      createdAt: mediaRow.created_at,
      caption: mediaRow.caption ?? undefined,
    };
  },
};
