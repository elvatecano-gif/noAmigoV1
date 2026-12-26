package mz.co.noamigo.repository;

import mz.co.noamigo.domain.entity.Promotion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface PromotionRepository extends JpaRepository<Promotion, UUID> {
    Optional<Promotion> findByCodeIgnoreCaseAndActiveTrue(String code);
    Optional<Promotion> findByCodeIgnoreCase(String code);
}
