import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Image,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  X,
  Camera,
  Image as ImageIcon,
  Save,
  Car,
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { updateProfile, uploadCarPicture } from '@/services/api';
import { getResponsivePadding } from '@/utils/responsive';
import { createLogger } from '@/utils/logger';
import {
  validateCarYear,
  validateCarMakeModel,
  validateStringLength,
  validateAndLog,
} from '@/utils/validation';

const log = createLogger('CarBuild');

export default function CarBuildScreen() {
  const { theme, user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  const padding = getResponsivePadding(24);

  const [carImage, setCarImage] = useState<string | null>(null);
  const [year, setYear] = useState<string>('');
  const [make, setMake] = useState<string>(user?.carMake || '');
  const [model, setModel] = useState<string>(user?.carModel || '');
  const [mods, setMods] = useState<string>(user?.carModifications || '');
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const handlePickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant camera roll permission to upload a photo.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1], // Square photo
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setCarImage(result.assets[0].uri);
      }
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to pick image');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant camera permission to take a photo.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1], // Square photo
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setCarImage(result.assets[0].uri);
      }
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to take photo');
    }
  };

  const handleImageSource = () => {
    Alert.alert(
      'Select Photo',
      'Choose a photo source',
      [
        { text: 'Camera', onPress: handleTakePhoto },
        { text: 'Gallery', onPress: handlePickImage },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const validateForm = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    // Validate year
    if (year.trim()) {
      const yearValidation = validateCarYear(year.trim());
      if (!validateAndLog(yearValidation, 'car-build year')) {
        newErrors.year = yearValidation.error || 'Invalid year';
      }
    }

    // Validate make (required)
    const makeValidation = validateCarMakeModel(make.trim(), 'Make');
    if (!validateAndLog(makeValidation, 'car-build make')) {
      newErrors.make = makeValidation.error || 'Invalid make';
    }

    // Validate model (required)
    const modelValidation = validateCarMakeModel(model.trim(), 'Model');
    if (!validateAndLog(modelValidation, 'car-build model')) {
      newErrors.model = modelValidation.error || 'Invalid model';
    }

    // Validate modifications (optional, but if provided, check length)
    if (mods.trim()) {
      const modsValidation = validateStringLength(mods.trim(), 0, 500, 'Modifications');
      if (!validateAndLog(modsValidation, 'car-build mods')) {
        newErrors.mods = modsValidation.error || 'Invalid modifications';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    log.info('Saving car build');
    
    // Clear previous errors
    setErrors({});

    // Validate form
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fix the errors before saving.');
      return;
    }

    setIsSaving(true);
    try {
      let carImageUrl: string | undefined = undefined;

      // Upload car image if provided
      if (carImage) {
        setIsUploadingImage(true);
        try {
          log.info('Uploading car image');
          carImageUrl = await uploadCarPicture(carImage);
          log.info('Car image uploaded successfully', { url: carImageUrl });
        } catch (imageError: any) {
          log.error('Failed to upload car image', imageError);
          Alert.alert('Image Upload Error', 'Failed to upload car image. Car details will still be saved.');
        } finally {
          setIsUploadingImage(false);
        }
      }

      // Update profile
      await updateProfile({
        car_make: make.trim(),
        car_model: model.trim(),
        car_modifications: mods.trim() || undefined,
        profile_picture: carImageUrl, // Use profile_picture instead of car_image
      });
      
      log.info('Car build saved successfully');
      Alert.alert('Success', 'Car build saved successfully!');
      router.back();
    } catch (error: any) {
      log.error('Failed to save car build', error);
      Alert.alert('Error', error?.message || 'Failed to save car build');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 16, paddingHorizontal: padding }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <X size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>My Car Build</Text>
        <TouchableOpacity
          onPress={handleSave}
          disabled={isSaving}
          style={[styles.saveButton, { backgroundColor: isSaving ? colors.textSecondary : colors.primary }]}
        >
          <Save size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 16, paddingHorizontal: padding }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Car Photo Upload */}
        <View style={[styles.section, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Car Photo</Text>
          <TouchableOpacity
            style={[styles.imageUploadButton, { backgroundColor: colors.background, borderColor: colors.border }]}
            onPress={handleImageSource}
          >
            {carImage ? (
              <Image source={{ uri: carImage }} style={styles.carImage} />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Camera size={48} color={colors.textSecondary} />
                <Text style={[styles.imagePlaceholderText, { color: colors.textSecondary }]}>
                  Tap to add photo
                </Text>
              </View>
            )}
          </TouchableOpacity>
          {carImage && (
            <TouchableOpacity
              style={[styles.removeImageButton, { backgroundColor: colors.error }]}
              onPress={() => setCarImage(null)}
            >
              <Text style={styles.removeImageText}>Remove Photo</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Car Details */}
        <View style={[styles.section, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Car Details</Text>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Year</Text>
            <TextInput
              style={[
                styles.input, 
                { 
                  backgroundColor: colors.background, 
                  color: colors.text, 
                  borderColor: errors.year ? colors.error : colors.border 
                }
              ]}
              placeholder="e.g., 2020"
              placeholderTextColor={colors.textSecondary}
              value={year}
              onChangeText={(text) => {
                setYear(text);
                if (errors.year) {
                  setErrors(prev => ({ ...prev, year: '' }));
                }
              }}
              keyboardType="numeric"
              maxLength={4}
            />
            {errors.year && (
              <Text style={[styles.errorText, { color: colors.error }]}>{errors.year}</Text>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Make *</Text>
            <TextInput
              style={[
                styles.input, 
                { 
                  backgroundColor: colors.background, 
                  color: colors.text, 
                  borderColor: errors.make ? colors.error : colors.border 
                }
              ]}
              placeholder="e.g., Nissan"
              placeholderTextColor={colors.textSecondary}
              value={make}
              onChangeText={(text) => {
                setMake(text);
                if (errors.make) {
                  setErrors(prev => ({ ...prev, make: '' }));
                }
              }}
              autoCapitalize="words"
              maxLength={50}
            />
            {errors.make && (
              <Text style={[styles.errorText, { color: colors.error }]}>{errors.make}</Text>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Model *</Text>
            <TextInput
              style={[
                styles.input, 
                { 
                  backgroundColor: colors.background, 
                  color: colors.text, 
                  borderColor: errors.model ? colors.error : colors.border 
                }
              ]}
              placeholder="e.g., 350Z"
              placeholderTextColor={colors.textSecondary}
              value={model}
              onChangeText={(text) => {
                setModel(text);
                if (errors.model) {
                  setErrors(prev => ({ ...prev, model: '' }));
                }
              }}
              autoCapitalize="words"
              maxLength={50}
            />
            {errors.model && (
              <Text style={[styles.errorText, { color: colors.error }]}>{errors.model}</Text>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Modifications</Text>
            <TextInput
              style={[
                styles.textArea,
                { 
                  backgroundColor: colors.background, 
                  color: colors.text, 
                  borderColor: errors.mods ? colors.error : colors.border 
                },
              ]}
              placeholder="List your modifications (e.g., Coilovers, LSD, Turbo, etc.)"
              placeholderTextColor={colors.textSecondary}
              value={mods}
              onChangeText={(text) => {
                setMods(text);
                if (errors.mods) {
                  setErrors(prev => ({ ...prev, mods: '' }));
                }
              }}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              maxLength={500}
            />
            {errors.mods && (
              <Text style={[styles.errorText, { color: colors.error }]}>{errors.mods}</Text>
            )}
            <Text style={[styles.charCount, { color: colors.textSecondary }]}>
              {mods.length}/500 characters
            </Text>
          </View>
        </View>

        {/* Save Button */}
        <TouchableOpacity
          style={[
            styles.saveButtonLarge, 
            { 
              backgroundColor: (isSaving || isUploadingImage) ? colors.textSecondary : colors.primary,
              opacity: (isSaving || isUploadingImage) ? 0.7 : 1,
            }
          ]}
          onPress={handleSave}
          disabled={isSaving || isUploadingImage}
        >
          <Save size={24} color="#FFFFFF" />
          <Text style={styles.saveButtonText}>
            {isUploadingImage ? 'Uploading Image...' : isSaving ? 'Saving...' : 'Save Car Build'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  saveButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingTop: 16,
  },
  section: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  imageUploadButton: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  carImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderText: {
    fontSize: 14,
    marginTop: 8,
  },
  removeImageButton: {
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  removeImageText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
  },
  textArea: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
    minHeight: 100,
  },
  saveButtonLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  errorText: {
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  charCount: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'right',
  },
});

