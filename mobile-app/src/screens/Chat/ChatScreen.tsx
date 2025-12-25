import React, { useState, useRef } from 'react';
import { View, StyleSheet, FlatList, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, TextInput, IconButton, Surface, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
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
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: "Hi! I'm your AI fitness coach. Ask me anything about your diet, program, or fitness goals!",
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

  const renderMessage = ({ item }: { item: Message }) => (
    <View
      style={[
        styles.messageBubble,
        item.role === 'user'
          ? [styles.userBubble, { backgroundColor: theme.colors.primary }]
          : [styles.aiBubble, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }],
      ]}
    >
      <Text
        style={[
          styles.messageText,
          item.role === 'user'
            ? styles.userText
            : [styles.aiText, { color: theme.colors.onSurface }],
        ]}
      >
        {item.content}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['top']}>
      <View style={[styles.header, { borderBottomColor: theme.colors.outline }]}>
        <Text variant="headlineSmall" style={[styles.title, { color: theme.colors.onBackground }]}>
          AI Coach
        </Text>
        <Text variant="bodySmall" style={[styles.limitText, { color: theme.colors.onSurfaceVariant }]}>
          {messagesRemaining} messages left today
        </Text>
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
      />

      {isTyping && (
        <View style={styles.typingIndicator}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text variant="bodySmall" style={[styles.typingText, { color: theme.colors.onSurfaceVariant }]}>
            AI is typing...
          </Text>
        </View>
      )}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Surface style={[styles.inputContainer, { backgroundColor: theme.colors.surface }]} elevation={2}>
          <TextInput
            placeholder={
              messagesRemaining > 0
                ? "Ask about your diet, program..."
                : "Daily limit reached. Upgrade to Pro!"
            }
            value={inputText}
            onChangeText={setInputText}
            mode="outlined"
            style={[styles.input, { backgroundColor: theme.colors.surface }]}
            disabled={messagesRemaining <= 0}
            onSubmitEditing={sendMessage}
            outlineColor={theme.colors.outline}
            activeOutlineColor={theme.colors.primary}
          />
          <IconButton
            icon="send"
            mode="contained"
            containerColor={theme.colors.primary}
            iconColor="#FFFFFF"
            onPress={sendMessage}
            disabled={!inputText.trim() || messagesRemaining <= 0}
          />
        </Surface>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontWeight: 'bold',
  },
  limitText: {},
  messagesList: {
    padding: 16,
    flexGrow: 1,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
    marginBottom: 12,
  },
  userBubble: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  userText: {
    color: '#FFFFFF',
  },
  aiText: {},
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  typingText: {
    marginLeft: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  input: {
    flex: 1,
    marginRight: 8,
  },
});
