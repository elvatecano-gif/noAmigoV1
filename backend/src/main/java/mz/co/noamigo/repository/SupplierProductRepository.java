package mz.co.noamigo.repository;

import mz.co.noamigo.domain.entity.SupplierProduct;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SupplierProductRepository extends JpaRepository<SupplierProduct, UUID> {
    List<SupplierProduct> findByProductIdAndAvailableTrue(UUID productId);
    List<SupplierProduct> findBySupplierId(UUID supplierId);
}
