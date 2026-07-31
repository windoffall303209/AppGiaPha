import { File } from 'expo-file-system';
import { ImagePickerAsset } from 'expo-image-picker';

import { MediaAsset } from '../types';
import {
  apiRequest,
  getApiSession,
  resolveApiAssetUrl,
} from './apiClient';

const IMAGE_UPLOAD_LIMIT = 5 * 1024 * 1024;
const ALBUM_MEDIA_LIMIT = 6 * 1024 * 1024;

export interface UploadMediaOptions {
  bucket: 'avatars' | 'family-media';
  familyId?: string;
  memberId?: string;
  entityType?:
    | 'profile'
    | 'member'
    | 'album'
    | 'event'
    | 'post'
    | 'family_dashboard';
  entityId?: string;
  caption?: string;
}

function extensionFor(asset: ImagePickerAsset) {
  const fileExtension = asset.fileName?.split('.').pop()?.toLowerCase();
  if (fileExtension && /^[a-z0-9]+$/.test(fileExtension)) {
    return fileExtension;
  }
  return (
    asset.mimeType?.split('/').pop()?.toLowerCase().replace('jpeg', 'jpg') ||
    'bin'
  );
}

function fileNameFor(asset: ImagePickerAsset) {
  return (
    asset.fileName ||
    `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extensionFor(asset)}`
  );
}

async function uploadImage(asset: ImagePickerAsset) {
  const form = new FormData();
  form.append(
    'image',
    {
      uri: asset.uri,
      name: fileNameFor(asset),
      type: asset.mimeType || 'image/jpeg',
    } as any,
  );
  const result = await apiRequest<{ url: string }>('/posts/uploads/images', {
    method: 'POST',
    body: form,
  });
  return resolveApiAssetUrl(result.url) ?? result.url;
}

export const mediaUploadService = {
  async uploadToStorage(
    asset: ImagePickerAsset,
    options: UploadMediaOptions,
  ): Promise<MediaAsset> {
    if (options.bucket === 'family-media' && !options.familyId) {
      throw new Error('Thiếu mã gia phả cho tệp hoạt động.');
    }

    const session = await getApiSession();
    if (!session) throw new Error('AUTH_REQUIRED');
    const file = new File(asset.uri);
    const size = asset.fileSize ?? file.size;
    const isVideo = asset.type === 'video';
    const limit = isVideo ? ALBUM_MEDIA_LIMIT : IMAGE_UPLOAD_LIMIT;
    if (size > limit) {
      throw new Error(
        isVideo
          ? 'Video lớn hơn 6 MB. Backend web hiện chỉ nhận media album dưới 6 MB.'
          : 'Ảnh lớn hơn 5 MB. Đây là giới hạn upload của backend web.',
      );
    }

    let publicUrl: string;
    if (isVideo) {
      if (options.entityType !== 'album' || !options.entityId) {
        throw new Error('Backend web chỉ hỗ trợ video trong album.');
      }
      publicUrl = `data:${asset.mimeType || 'video/mp4'};base64,${await file.base64()}`;
    } else {
      publicUrl = await uploadImage(asset);
    }

    const mimeType =
      asset.mimeType || (isVideo ? 'video/mp4' : 'image/jpeg');
    const createdAt = new Date().toISOString();

    if (options.entityType === 'album' && options.entityId) {
      const row = await apiRequest<Record<string, any>>(
        `/albums/${options.entityId}/media`,
        {
          method: 'POST',
          body: {
            type: isVideo ? 'VIDEO' : 'IMAGE',
            url: publicUrl,
            thumbnailUrl: isVideo ? null : publicUrl,
            fileName: fileNameFor(asset),
            description: options.caption || null,
          },
        },
      );
      return {
        id: String(row.id),
        familyId: options.familyId,
        albumId: options.entityId,
        ownerId: String(row.uploadedById ?? session.user.id),
        memberId: options.memberId,
        bucket: 'family-media',
        path: publicUrl,
        kind: isVideo ? 'video' : 'image',
        mimeType,
        sizeBytes: size,
        publicUrl,
        createdAt: row.uploadedAt ?? createdAt,
        caption: row.description ?? options.caption,
      };
    }

    return {
      id: `upload-${Date.now()}`,
      familyId: options.familyId,
      ownerId: String(session.user.id),
      memberId: options.memberId,
      bucket: options.bucket,
      path: publicUrl,
      kind: isVideo ? 'video' : 'image',
      mimeType,
      sizeBytes: size,
      publicUrl,
      createdAt,
      caption: options.caption,
    };
  },
};

