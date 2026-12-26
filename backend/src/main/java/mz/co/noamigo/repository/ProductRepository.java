package mz.co.noamigo.repository;

import mz.co.noamigo.domain.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface ProductRepository extends JpaRepository<Product, UUID> {
    @EntityGraph(attributePaths = {"category", "images"})
    Optional<Product> findBySlug(String slug);

    Optional<Product> findBySku(String sku);

    @EntityGraph(attributePaths = {"category", "images"})
    @Query("""
            SELECT p FROM Product p
            WHERE p.active = true
              AND (:categorySlug IS NULL OR p.category.slug = :categorySlug)
              AND (:query IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :query, '%'))
                   OR LOWER(p.description) LIKE LOWER(CONCAT('%', :query, '%')))
            """)
    Page<Product> searchActive(
            @Param("categorySlug") String categorySlug,
            @Param("query") String query,
            Pageable pageable
    );
}
