import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
} from 'react-native';
import { useTheme, spacing, typography, borderRadius } from '../theme';
import { useStore } from '../store';
import { Article } from '../types';
import { Card } from '../components/Card';
import { TextInput } from '../components/TextInput';
import { IconButton } from '../components/IconButton';

const CATEGORIES = ['All', 'Education', 'Fertility', 'Health', 'Wellness', 'Analytics'];

export const InsightsScreen: React.FC = () => {
  const { colors } = useTheme();
  const articles = useStore((state) => state.articles);
  const loadArticles = useStore((state) => state.loadArticles);
  const searchArticles = useStore((state) => state.searchArticles);
  const isPremium = useStore((state) => state.isPremium);

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Article[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [showArticleModal, setShowArticleModal] = useState(false);

  useEffect(() => {
    loadArticles();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      searchArticles(searchQuery).then(setSearchResults);
    } else {
      setSearchResults([]);
    }
  }, [searchQuery]);

  const getFilteredArticles = () => {
    const source = searchQuery ? searchResults : articles;

    if (selectedCategory === 'All') {
      return source;
    }

    return source.filter((article) => article.category === selectedCategory);
  };

  const handleArticlePress = (article: Article) => {
    if (article.premium && !isPremium) {
      // Show premium upsell
      return;
    }
    setSelectedArticle(article);
    setShowArticleModal(true);
  };

  const renderCategoryFilter = () => (
    <View style={styles.categoryContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {CATEGORIES.map((category) => (
          <TouchableOpacity
            key={category}
            onPress={() => setSelectedCategory(category)}
            style={[
              styles.categoryChip,
              {
                backgroundColor:
                  selectedCategory === category ? colors.primary : colors.surface,
                borderColor:
                  selectedCategory === category ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.categoryText,
                {
                  color: selectedCategory === category ? '#FFFFFF' : colors.text,
                },
              ]}
            >
              {category}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderArticleItem = ({ item }: { item: Article }) => (
    <Card
      elevated
      style={styles.articleCard}
      onPress={() => handleArticlePress(item)}
    >
      <View style={styles.articleHeader}>
        <View style={styles.articleBadge}>
          <Text style={[styles.badgeText, { color: colors.primary }]}>
            {item.category}
          </Text>
        </View>
        {item.premium && (
          <View style={[styles.premiumBadge, { backgroundColor: colors.warning }]}>
            <Text style={styles.premiumText}>Premium</Text>
          </View>
        )}
      </View>
      <Text style={[styles.articleTitle, { color: colors.text }]}>
        {item.title}
      </Text>
      <Text
        style={[styles.articlePreview, { color: colors.textSecondary }]}
        numberOfLines={2}
      >
        {item.body}
      </Text>
      <View style={styles.articleFooter}>
        <Text style={[styles.readMore, { color: colors.primary }]}>
          Read more →
        </Text>
      </View>
    </Card>
  );

  const renderArticleModal = () => (
    <Modal
      visible={showArticleModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowArticleModal(false)}
    >
      <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
        <View style={styles.modalHeader}>
          <Text style={[styles.modalTitle, { color: colors.text }]}>Article</Text>
          <IconButton
            icon={<Text style={{ color: colors.text, fontSize: 24 }}>×</Text>}
            onPress={() => setShowArticleModal(false)}
            accessibilityLabel="Close article"
          />
        </View>
        <ScrollView style={styles.modalContent}>
          {selectedArticle && (
            <>
              <View style={styles.articleBadge}>
                <Text style={[styles.badgeText, { color: colors.primary }]}>
                  {selectedArticle.category}
                </Text>
              </View>
              <Text style={[styles.modalArticleTitle, { color: colors.text }]}>
                {selectedArticle.title}
              </Text>
              <Text style={[styles.articleBody, { color: colors.text }]}>
                {selectedArticle.body}
              </Text>
              <View style={styles.tagsContainer}>
                {selectedArticle.tags.map((tag) => (
                  <View
                    key={tag}
                    style={[styles.tag, { backgroundColor: colors.surface }]}
                  >
                    <Text style={[styles.tagText, { color: colors.textSecondary }]}>
                      #{tag}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.screenTitle, { color: colors.text }]}>Insights</Text>
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search articles..."
          containerStyle={styles.searchInput}
        />
      </View>

      {renderCategoryFilter()}

      <FlatList
        data={getFilteredArticles()}
        renderItem={renderArticleItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No articles found
            </Text>
          </View>
        }
      />

      {renderArticleModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: spacing.md,
    paddingTop: spacing.xl,
  },
  screenTitle: {
    fontSize: typography.sizes.xxxl,
    fontWeight: typography.weights.bold,
    marginBottom: spacing.md,
  },
  searchInput: {
    marginBottom: spacing.sm,
  },
  categoryContainer: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  categoryChip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    marginRight: spacing.sm,
  },
  categoryText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
  },
  listContent: {
    padding: spacing.md,
  },
  articleCard: {
    marginBottom: spacing.md,
  },
  articleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  articleBadge: {
    alignSelf: 'flex-start',
    marginBottom: spacing.sm,
  },
  badgeText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    textTransform: 'uppercase',
  },
  premiumBadge: {
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  premiumText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: '#FFFFFF',
  },
  articleTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.sm,
  },
  articlePreview: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.sizes.sm * typography.lineHeights.relaxed,
  },
  articleFooter: {
    marginTop: spacing.sm,
  },
  readMore: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
  },
  emptyContainer: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: typography.sizes.md,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    paddingTop: spacing.xl,
  },
  modalTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
  },
  modalContent: {
    flex: 1,
    padding: spacing.md,
  },
  modalArticleTitle: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.bold,
    marginBottom: spacing.md,
  },
  articleBody: {
    fontSize: typography.sizes.md,
    lineHeight: typography.sizes.md * typography.lineHeights.relaxed,
    marginBottom: spacing.lg,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  tag: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  tagText: {
    fontSize: typography.sizes.xs,
  },
});
