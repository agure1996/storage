package dev.wordnomad.api.content;

import static dev.wordnomad.api.support.Fixtures.PAIR;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import dev.wordnomad.api.common.config.CacheConfig;
import dev.wordnomad.api.language.LanguagePair;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.CacheManager;
import org.springframework.cache.concurrent.ConcurrentMapCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;

/** Content is read once per pair and file, then served from the cache. */
@SpringJUnitConfig(CourseContentServiceCachingTest.Config.class)
class CourseContentServiceCachingTest {

    @Configuration
    @Import({CacheConfig.class, CourseContentService.class})
    static class Config {
        @Bean
        CacheManager cacheManager() {
            return new ConcurrentMapCacheManager();
        }
    }

    @MockitoBean
    CourseContentSource source;

    @Autowired
    CourseContentService service;

    @Test
    void readsEachFileOncePerPair() {
        List<WordBankEntry> bank = List.of(new WordBankEntry(1, "fiets", "bike", Article.DE, null, null, null));
        when(source.readList(any(), eq(ContentFile.WORD_BANK), eq(WordBankEntry.class))).thenReturn(bank);

        assertThat(service.wordBank(PAIR)).isEqualTo(bank);
        assertThat(service.wordBank(PAIR)).isEqualTo(bank);
        service.wordBank(LanguagePair.of("en-GB", "de-DE"));

        verify(source, times(1)).readList(PAIR, ContentFile.WORD_BANK, WordBankEntry.class);
        verify(source, times(1)).readList(LanguagePair.of("en-GB", "de-DE"), ContentFile.WORD_BANK, WordBankEntry.class);
    }

    @Test
    void aFurtherDialectIsLaidOverTheFileAndCachedOnItsOwn() {
        LanguagePair arabic = LanguagePair.of("en-GB", "ar-SA");
        when(source.readList(arabic, ContentFile.WORD_BANK, WordBankEntry.class)).thenReturn(List.of(
                new WordBankEntry(1, "مَاذَا", "what", Article.NONE, "mādhā", "وِشْ", "wish"),
                new WordBankEntry(2, "كِتَاب", "book", Article.NONE, "kitāb", null, null)));
        when(source.readDialectForms(arabic, "ar-EG")).thenReturn(
                new DialectForms(java.util.Map.of("مَاذَا", new DialectForms.Form("إِيه", "ēh")), null, null));

        List<WordBankEntry> egyptian = service.wordBank(arabic, "ar-EG");
        service.wordBank(arabic, "ar-EG");

        assertThat(egyptian).extracting(WordBankEntry::dialect).containsExactly("إِيه", null);
        verify(source, times(1)).readDialectForms(arabic, "ar-EG");
    }
}
