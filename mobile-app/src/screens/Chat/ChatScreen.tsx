import React, { useState, useRef } from 'react';
import { View, StyleSheet, FlatList, KeyboardAvoidingView, Platform, TouchableOpacity, TextInput } from 'react-native';
import { Text, IconButton, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { RATE_LIMITS } from '../../config/constants';
import { api } from '../../services/api';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export default function ChatScreen() {
  const { user, usage } = useUser();
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const keyboardOffset = Platform.OS === 'ios' ? insets.bottom : 0;
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: "Hi! I'm your AI fitness coach. Ask me anything about your diet and goals!",
      timestamp: new Date(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const isFree = user?.tier === 'free';
  const messagesRemaining = isFree
    ? RATE_LIMITS.free.chat_per_day - usage.chat_today
    : RATE_LIMITS.pro.chat_per_day - usage.chat_today;

  const sendMessage = async () => {
    if (!inputText.trim() || messagesRemaining <= 0) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputText.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    const messageText = inputText.trim();
    setInputText('');
    setIsTyping(true);

    try {
      const response = await api.sendChatMessage(messageText);

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.data?.response || response.response || 'I received your message but had trouble generating a response. Please try again.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (error: any) {
      console.error('Chat error:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: error.response?.data?.message || 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  const renderMessage = ({ item, index }: { item: Message; index: number }) => {
    const isUser = item.role === 'user';
    const showTimestamp = index === messages.length - 1 ||
      messages[index + 1]?.role !== item.role;

    return (
      <View style={[styles.messageWrapper, isUser && styles.messageWrapperUser]}>
        {!isUser && (
          <View style={[styles.avatarContainer, { backgroundColor: theme.colors.primary }]}>
            <IconButton
              icon="robot-outline"
              iconColor={isDark ? '#101f22' : '#000000'}
              size={16}
              style={styles.avatarIcon}
            />
          </View>
        )}
        <View style={styles.messageContent}>
          <View
            style={[
              styles.messageBubble,
              isUser
                ? [styles.userBubble, { backgroundColor: theme.colors.primary }]
                : [styles.aiBubble, { backgroundColor: isDark ? '#1f2e32' : '#e5e7eb' }],
            ]}
          >
            <Text
              style={[
                styles.messageText,
                isUser
                  ? { color: isDark ? '#101f22' : '#000000' }
                  : { color: theme.colors.onSurface },
              ]}
            >
              {item.content}
            </Text>
          </View>
          {showTimestamp && (
            <Text style={[styles.timestamp, { color: theme.colors.onSurfaceVariant }, isUser && styles.timestampUser]}>
              {formatTime(item.timestamp)}
            </Text>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.colors.outline }]}>
        <View style={styles.headerLeft}>
          <View style={[styles.headerAvatar, { backgroundColor: theme.colors.primary }]}>
            <IconButton
              icon="robot-outline"
              iconColor={isDark ? '#101f22' : '#000000'}
              size={22}
              style={styles.headerAvatarIcon}
            />
            <View style={styles.onlineIndicator} />
          </View>
          <View>
            <Text variant="titleMedium" style={[styles.headerTitle, { color: theme.colors.onBackground }]}>
              AI Coach
            </Text>
            <Text variant="bodySmall" style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}>
              {messagesRemaining} messages left today
            </Text>
          </View>
        </View>
      </View>

      {/* Messages List */}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
        showsVerticalScrollIndicator={false}
      />

      {/* Typing Indicator */}
      {isTyping && (
        <View style={styles.typingWrapper}>
          <View style={[styles.avatarContainer, { backgroundColor: theme.colors.primary }]}>
            <IconButton
              icon="robot-outline"
              iconColor={isDark ? '#101f22' : '#000000'}
              size={16}
              style={styles.avatarIcon}
            />
          </View>
          <View style={[styles.typingBubble, { backgroundColor: isDark ? '#1f2e32' : '#e5e7eb' }]}>
            <View style={styles.typingDots}>
              <View style={[styles.typingDot, { backgroundColor: theme.colors.onSurfaceVariant }]} />
              <View style={[styles.typingDot, styles.typingDotMiddle, { backgroundColor: theme.colors.onSurfaceVariant }]} />
              <View style={[styles.typingDot, { backgroundColor: theme.colors.onSurfaceVariant }]} />
            </View>
          </View>
        </View>
      )}

      {/* Input Area */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={keyboardOffset}
      >
        <View
          style={[
            styles.inputWrapper,
            {
              backgroundColor: theme.colors.background,
              paddingBottom: Platform.OS === 'ios' ? Math.max(8, insets.bottom - 12) : 12,
            },
          ]}
        >
          <View style={styles.gradientOverlay} />
          <View
            style={[
              styles.inputContainer,
              { backgroundColor: isDark ? '#1f2e32' : '#FFFFFF', borderColor: theme.colors.outline },
            ]}
          >
            <TextInput
              placeholder={
                messagesRemaining > 0
                  ? "Ask about your diet or goals..."
                  : "Daily limit reached"
              }
              placeholderTextColor={theme.colors.onSurfaceVariant}
              value={inputText}
              onChangeText={setInputText}
              style={[styles.textInput, { color: theme.colors.onSurface }]}
              editable={messagesRemaining > 0}
              onSubmitEditing={sendMessage}
              returnKeyType="send"
              multiline={false}
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                { backgroundColor: theme.colors.primary },
                (!inputText.trim() || messagesRemaining <= 0) && styles.sendButtonDisabled,
              ]}
              onPress={sendMessage}
              disabled={!inputText.trim() || messagesRemaining <= 0}
              activeOpacity={0.7}
            >
              <IconButton
                icon="send"
                iconColor={isDark ? '#101f22' : '#000000'}
                size={20}
                style={styles.sendIcon}
              />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  headerAvatarIcon: {
    margin: 0,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#22c55e',
    borderWidth: 2,
    borderColor: '#101f22',
  },
  headerTitle: {
    fontWeight: 'bold',
  },
  headerSubtitle: {},
  messagesList: {
    padding: 16,
    paddingBottom: 100,
  },
  messageWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 16,
    gap: 8,
  },
  messageWrapperUser: {
    flexDirection: 'row-reverse',
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  avatarIcon: {
    margin: 0,
  },
  messageContent: {
    maxWidth: '80%',
  },
  messageBubble: {
    padding: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
  },
  userBubble: {
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 22,
  },
  timestamp: {
    fontSize: 10,
    marginTop: 4,
    marginLeft: 4,
  },
  timestampUser: {
    textAlign: 'right',
    marginRight: 4,
    marginLeft: 0,
  },
  typingWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 8,
  },
  typingBubble: {
    padding: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
  },
  typingDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  typingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    opacity: 0.6,
  },
  typingDotMiddle: {
    opacity: 0.8,
  },
  inputWrapper: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },
  gradientOverlay: {
    position: 'absolute',
    top: -48,
    left: 0,
    right: 0,
    height: 48,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 8,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendIcon: {
    margin: 0,
  },
});
