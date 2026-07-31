import * as ImagePicker from 'expo-image-picker';
import { useCallback, useState } from 'react';

import {
  mediaUploadService,
  UploadMediaOptions,
} from '../services/mediaUploadService';
import { MediaAsset } from '../types';

interface PickAndUploadOptions extends UploadMediaOptions {
  allowVideo?: boolean;
  allowsEditing?: boolean;
}

export function useImageUpload() {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string>();

  const pickAndUpload = useCallback(
    async (
      options: PickAndUploadOptions,
    ): Promise<MediaAsset | undefined> => {
      setError(undefined);
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('Bạn cần cho phép truy cập thư viện ảnh.');
        return undefined;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: options.allowVideo ? ['images', 'videos'] : ['images'],
        allowsEditing: options.allowsEditing ?? !options.allowVideo,
        aspect: options.allowVideo ? undefined : [1, 1],
        quality: 0.9,
        selectionLimit: 1,
      });
      if (result.canceled || !result.assets[0]) return undefined;

      setUploading(true);
      try {
        return await mediaUploadService.uploadToStorage(
          result.assets[0],
          options,
        );
      } catch (uploadError) {
        const message =
          uploadError instanceof Error
            ? uploadError.message
            : 'Không thể lưu tệp trên thiết bị.';
        setError(message);
        return undefined;
      } finally {
        setUploading(false);
      }
    },
    [],
  );

  return { error, pickAndUpload, uploading };
}
