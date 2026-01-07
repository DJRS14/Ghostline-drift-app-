import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
  Platform,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  X,
  Share2,
  Copy,
  QrCode,
  MessageSquare,
  Check,
} from 'lucide-react-native';
import { Modal } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getResponsivePadding } from '@/utils/responsive';
import * as Clipboard from 'expo-clipboard';
import { useToast } from '@/contexts/ToastContext';

export default function InviteDriversScreen() {
  const { theme, user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  const padding = getResponsivePadding(24);
  const { showToast } = useToast();

  // Generate invite link (in production, this would be a unique link per user)
  const inviteLink = `https://ghostline.app/invite/${user?.id || 'user'}`;
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      await Clipboard.setStringAsync(inviteLink);
      setCopied(true);
      showToast('Invite link copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch (error: any) {
      showToast(error?.message || 'Failed to copy link', 'error');
    }
  };

  const handleShare = async (method: string) => {
    const inviteCode = user?.id?.substring(0, 8).toUpperCase() || 'GHOSTLINE';
    const message = `Join me on GHOSTLINE! 🏎️\n\nDownload the app and use my invite code: ${inviteCode}\n\n${inviteLink}`;

    try {
      if (method === 'sms') {
        const smsUrl = `sms:?body=${encodeURIComponent(message)}`;
        const canOpen = await Linking.canOpenURL(smsUrl);
        if (canOpen) {
          await Linking.openURL(smsUrl);
        } else {
          await Share.share({ message });
        }
      } else if (method === 'instagram') {
        // Instagram doesn't support direct text sharing via URL scheme
        // Use generic share which will allow user to choose Instagram from share sheet
        const instagramUrl = `instagram://share?url=${encodeURIComponent(inviteLink)}`;
        const canOpen = await Linking.canOpenURL(instagramUrl);
        if (canOpen) {
          // Try to open Instagram app first
          try {
            await Linking.openURL(instagramUrl);
          } catch {
            // Fallback to generic share
            await Share.share({
              message,
              title: 'Invite to GHOSTLINE',
              url: inviteLink,
            });
          }
        } else {
          // Fallback to generic share
          await Share.share({
            message,
            title: 'Invite to GHOSTLINE',
            url: inviteLink,
          });
        }
      } else if (method === 'discord') {
        // Discord doesn't have a direct share URL scheme, use generic share
        // Users can paste the link in Discord
        await Share.share({
          message,
          title: 'Invite to GHOSTLINE',
          url: inviteLink,
        });
      } else if (method === 'facebook') {
        const facebookUrl = `fb://share?text=${encodeURIComponent(message)}`;
        const canOpen = await Linking.canOpenURL(facebookUrl);
        if (canOpen) {
          await Linking.openURL(facebookUrl);
        } else {
          // Fallback to web Facebook
          const webUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(inviteLink)}&quote=${encodeURIComponent(message)}`;
          await Linking.openURL(webUrl);
        }
      } else if (method === 'messenger') {
        const messengerUrl = `fb-messenger://share?link=${encodeURIComponent(inviteLink)}`;
        const canOpen = await Linking.canOpenURL(messengerUrl);
        if (canOpen) {
          await Linking.openURL(messengerUrl);
        } else {
          Alert.alert('Messenger Not Available', 'Please install Facebook Messenger to share via Messenger.');
        }
      } else {
        // Generic share for other platforms
        await Share.share({
          message,
          title: 'Invite to GHOSTLINE',
          url: inviteLink,
        });
      }
    } catch (error: any) {
      showToast(error?.message || 'Failed to share', 'error');
    }
  };

  const [showQRModal, setShowQRModal] = useState(false);

  const handleQRCode = () => {
    // Validation
    if (!inviteLink || inviteLink.trim().length === 0) {
      Alert.alert('Error', 'Invite link is not available');
      return;
    }
    
    // Show QR code modal
    setShowQRModal(true);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 16, paddingHorizontal: padding }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <X size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Invite Drivers</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 16, paddingHorizontal: padding }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Invite Link Section */}
        <View style={[styles.linkCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.linkTitle, { color: colors.text }]}>Your Invite Link</Text>
          <View style={[styles.linkContainer, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <Text style={[styles.linkText, { color: colors.text }]} numberOfLines={1}>
              {inviteLink}
            </Text>
            <TouchableOpacity
              style={[styles.copyButton, { backgroundColor: colors.primary }]}
              onPress={handleCopyLink}
            >
              {copied ? (
                <Check size={20} color="#FFFFFF" />
              ) : (
                <Copy size={20} color="#FFFFFF" />
              )}
            </TouchableOpacity>
          </View>
          <Text style={[styles.linkNote, { color: colors.textSecondary }]}>
            Share this link to invite drivers to join GHOSTLINE
          </Text>
        </View>

        {/* Share Options */}
        <View style={[styles.shareSection, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Share Via</Text>

          <TouchableOpacity
            style={[styles.shareOption, { backgroundColor: colors.background, borderColor: colors.border }]}
            onPress={() => handleShare('sms')}
          >
            <MessageSquare size={24} color={colors.primary} />
            <Text style={[styles.shareOptionText, { color: colors.text }]}>SMS</Text>
            <Share2 size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.shareOption, { backgroundColor: colors.background, borderColor: colors.border }]}
            onPress={handleCopyLink}
          >
            <Copy size={24} color={colors.primary} />
            <Text style={[styles.shareOptionText, { color: colors.text }]}>Copy Link</Text>
            {copied ? (
              <Check size={20} color={colors.primary} />
            ) : (
              <Share2 size={20} color={colors.textSecondary} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.shareOption, { backgroundColor: colors.background, borderColor: colors.border }]}
            onPress={handleQRCode}
          >
            <QrCode size={24} color={colors.primary} />
            <Text style={[styles.shareOptionText, { color: colors.text }]}>QR Code</Text>
            <Share2 size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.shareOption, { backgroundColor: colors.background, borderColor: colors.border }]}
            onPress={() => handleShare('instagram')}
          >
            <Share2 size={24} color={colors.primary} />
            <Text style={[styles.shareOptionText, { color: colors.text }]}>Instagram</Text>
            <Share2 size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.shareOption, { backgroundColor: colors.background, borderColor: colors.border }]}
            onPress={() => handleShare('discord')}
          >
            <MessageSquare size={24} color={colors.primary} />
            <Text style={[styles.shareOptionText, { color: colors.text }]}>Discord</Text>
            <Share2 size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.shareOption, { backgroundColor: colors.background, borderColor: colors.border }]}
            onPress={() => handleShare('facebook')}
          >
            <Share2 size={24} color={colors.primary} />
            <Text style={[styles.shareOptionText, { color: colors.text }]}>Facebook</Text>
            <Share2 size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.shareOption, { backgroundColor: colors.background, borderColor: colors.border }]}
            onPress={() => handleShare('messenger')}
          >
            <MessageSquare size={24} color={colors.primary} />
            <Text style={[styles.shareOptionText, { color: colors.text }]}>Messenger</Text>
            <Share2 size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Info Section */}
        <View style={[styles.infoCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.infoTitle, { color: colors.text }]}>How It Works</Text>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            1. Share your invite link with other drivers{'\n'}
            2. They download GHOSTLINE and use your link{'\n'}
            3. They automatically become your friend when they join{'\n'}
            4. Start competing and comparing runs!
          </Text>
        </View>
      </ScrollView>

      {/* QR Code Modal */}
      <Modal
        visible={showQRModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowQRModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.qrModalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.qrModalHeader}>
              <Text style={[styles.qrModalTitle, { color: colors.text }]}>QR Code</Text>
              <TouchableOpacity onPress={() => setShowQRModal(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <View style={[styles.qrCodeContainer, { backgroundColor: colors.background }]}>
              <QRCode
                value={inviteLink}
                size={200}
                color={colors.text}
                backgroundColor={colors.background}
                logo={undefined}
                logoSize={30}
                logoBackgroundColor={colors.background}
                logoMargin={2}
                logoBorderRadius={15}
                quietZone={10}
                enableLinearGradient={false}
                ecl="M"
              />
              <Text style={[styles.qrCodeText, { color: colors.textSecondary }]}>
                Scan to join GHOSTLINE
              </Text>
              <Text style={[styles.qrCodeLink, { color: colors.text }]} numberOfLines={2}>
                {inviteLink}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.qrModalButton, { backgroundColor: colors.primary }]}
              onPress={handleCopyLink}
            >
              <Copy size={20} color="#FFFFFF" />
              <Text style={styles.qrModalButtonText}>Copy Link</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  scrollContent: {
    paddingTop: 16,
  },
  linkCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  linkTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  linkContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  linkText: {
    flex: 1,
    fontSize: 14,
    marginRight: 12,
  },
  copyButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  linkNote: {
    fontSize: 12,
  },
  shareSection: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  shareOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    gap: 12,
  },
  shareOptionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  infoCard: {
    padding: 20,
    borderRadius: 16,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 22,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  qrModalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  qrModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
  },
  qrModalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  qrCodeContainer: {
    width: '100%',
    padding: 32,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  qrCodeText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  qrCodeLink: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
  qrModalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
    width: '100%',
  },
  qrModalButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});







