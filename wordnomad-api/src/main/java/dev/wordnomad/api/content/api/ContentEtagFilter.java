package dev.wordnomad.api.content.api;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.ShallowEtagHeaderFilter;

/**
 * Adds an ETag (a hash of the response body) to content responses and answers a matching
 * {@code If-None-Match} with 304 Not Modified, so a browser downloads the 100 KB word bank once,
 * not on every page load. Only content URLs are touched; everything else passes straight through.
 */
@Component
public class ContentEtagFilter extends ShallowEtagHeaderFilter {

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !isContent(request.getRequestURI());
    }

    static boolean isContent(String uri) {
        return uri != null && uri.matches("/api/pairs/[^/]+/[^/]+/content/[^/]+");
    }
}
