package mz.co.noamigo.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import mz.co.noamigo.domain.entity.Category;
import mz.co.noamigo.domain.entity.Product;
import mz.co.noamigo.domain.entity.Review;
import mz.co.noamigo.domain.entity.User;
import mz.co.noamigo.repository.CategoryRepository;
import mz.co.noamigo.repository.ProductRepository;
import mz.co.noamigo.repository.ReviewRepository;
import mz.co.noamigo.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CatalogController {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;

    public record ReviewDto(
            UUID id,
            String authorName,
            Integer rating,
            String comment,
            Instant createdAt
    ) {}

    public record CreateReviewRequest(
            @NotNull @Min(1) @Max(5) Integer rating,
            @NotBlank String comment
    ) {}

    public record CategoryDto(UUID id, String name, String slug, String iconName) {}

    public record ProductDto(
            UUID id,
            String name,
            String slug,
            String sku,
            String description,
            BigDecimal priceMzn,
            BigDecimal compareAtPriceMzn,
            String categorySlug,
            String categoryName,
            String imageUrl,
            boolean featured,
            Integer estimatedDeliveryDays,
            BigDecimal ratingAverage,
            Integer reviewCount
    ) {
        static ProductDto from(Product p) {
            String primaryImage = p.getImages().isEmpty()
                    ? ""
                    : p.getImages().get(0).getUrl();
            return new ProductDto(
                    p.getId(),
                    p.getName(),
                    p.getSlug(),
                    p.getSku(),
                    p.getDescription(),
                    p.getPriceMzn(),
                    p.getCompareAtPriceMzn(),
                    p.getCategory().getSlug(),
                    p.getCategory().getName(),
                    primaryImage,
                    p.isFeatured(),
                    p.getEstimatedDeliveryDays(),
                    p.getRatingAverage(),
                    p.getReviewCount()
            );
        }
    }

    @GetMapping("/categories")
    public List<CategoryDto> listCategories() {
        return categoryRepository.findByActiveTrueOrderByDisplayOrderAsc().stream()
                .map(c -> new CategoryDto(c.getId(), c.getName(), c.getSlug(), c.getIconName()))
                .toList();
    }

    @GetMapping("/products")
    public Page<ProductDto> listProducts(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        PageRequest pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "featured"));
        return productRepository.searchActive(
                category != null && !category.isBlank() ? category : null,
                q != null && !q.isBlank() ? q : null,
                pageable
        ).map(ProductDto::from);
    }

    @GetMapping("/products/{slug}")
    public ResponseEntity<ProductDto> getProduct(@PathVariable String slug) {
        return productRepository.findBySlug(slug)
                .map(ProductDto::from)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/products/{slug}/reviews")
    @Transactional(readOnly = true)
    public ResponseEntity<List<ReviewDto>> listReviews(@PathVariable String slug) {
        Product product = productRepository.findBySlug(slug).orElse(null);
        if (product == null) {
            return ResponseEntity.notFound().build();
        }
        var reviews = reviewRepository.findByProductIdOrderByCreatedAtDesc(product.getId()).stream()
                .map(r -> new ReviewDto(
                        r.getId(),
                        r.getUser().getFullName(),
                        r.getRating(),
                        r.getComment(),
                        r.getCreatedAt()
                ))
                .toList();
        return ResponseEntity.ok(reviews);
    }

    @PostMapping("/products/{slug}/reviews")
    @Transactional
    public ResponseEntity<?> createReview(
            @PathVariable String slug,
            @Valid @RequestBody CreateReviewRequest req,
            Authentication auth
    ) {
        Product product = productRepository.findBySlug(slug).orElse(null);
        if (product == null) {
            return ResponseEntity.notFound().build();
        }
        User user = userRepository.findByEmail(auth.getName()).orElse(null);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        Review review = new Review();
        review.setProduct(product);
        review.setUser(user);
        review.setRating(req.rating());
        review.setComment(req.comment().trim());
        Review saved = reviewRepository.save(review);

        List<Review> allReviews = reviewRepository.findByProductIdOrderByCreatedAtDesc(product.getId());
        double avg = allReviews.stream()
                .mapToInt(Review::getRating)
                .average()
                .orElse(req.rating());
        product.setReviewCount(allReviews.size());
        product.setRatingAverage(BigDecimal.valueOf(avg).setScale(2, RoundingMode.HALF_UP));
        productRepository.save(product);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "review", new ReviewDto(
                        saved.getId(),
                        user.getFullName(),
                        saved.getRating(),
                        saved.getComment(),
                        saved.getCreatedAt()
                ),
                "ratingAverage", product.getRatingAverage(),
                "reviewCount", product.getReviewCount()
        ));
    }
}
