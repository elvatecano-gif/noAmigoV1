package mz.co.noamigo.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import mz.co.noamigo.domain.entity.Product;
import mz.co.noamigo.domain.entity.Supplier;
import mz.co.noamigo.domain.entity.SupplierProduct;
import mz.co.noamigo.repository.ProductRepository;
import mz.co.noamigo.repository.SupplierProductRepository;
import mz.co.noamigo.repository.SupplierRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/suppliers")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'GESTOR_ENCOMENDAS')")
public class SupplierController {

    private final SupplierRepository supplierRepository;
    private final SupplierProductRepository supplierProductRepository;
    private final ProductRepository productRepository;

    public record CreateSupplierRequest(
            @NotBlank String name,
            String contactName,
            String whatsapp,
            String email,
            String city,
            Integer defaultLeadTimeDays
    ) {}

    public record AssociateProductRequest(
            @NotNull UUID productId,
            @NotNull BigDecimal costPriceMzn,
            Integer leadTimeDays,
            String supplierSku,
            boolean available
    ) {}

    @GetMapping
    public List<Supplier> listSuppliers() {
        return supplierRepository.findByActiveTrueOrderByNameAsc();
    }

    @PostMapping
    public ResponseEntity<Supplier> createSupplier(@Valid @RequestBody CreateSupplierRequest req) {
        Supplier supplier = new Supplier();
        supplier.setName(req.name());
        supplier.setContactName(req.contactName());
        supplier.setWhatsapp(req.whatsapp());
        supplier.setEmail(req.email());
        supplier.setCity(req.city() != null ? req.city() : "Maputo");
        supplier.setDefaultLeadTimeDays(req.defaultLeadTimeDays() != null ? req.defaultLeadTimeDays() : 2);
        return ResponseEntity.status(HttpStatus.CREATED).body(supplierRepository.save(supplier));
    }

    @PostMapping("/{supplierId}/products")
    public ResponseEntity<?> associateProduct(
            @PathVariable UUID supplierId,
            @Valid @RequestBody AssociateProductRequest req
    ) {
        Supplier supplier = supplierRepository.findById(supplierId).orElse(null);
        Product product = productRepository.findById(req.productId()).orElse(null);
        if (supplier == null || product == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Fornecedor ou produto não encontrado."));
        }

        SupplierProduct sp = new SupplierProduct();
        sp.setSupplier(supplier);
        sp.setProduct(product);
        sp.setCostPriceMzn(req.costPriceMzn());
        sp.setLeadTimeDays(req.leadTimeDays() != null ? req.leadTimeDays() : supplier.getDefaultLeadTimeDays());
        sp.setSupplierSku(req.supplierSku());
        sp.setAvailable(req.available());
        supplierProductRepository.save(sp);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "id", sp.getId(),
                "supplier", supplier.getName(),
                "product", product.getName(),
                "costPriceMzn", sp.getCostPriceMzn(),
                "available", sp.isAvailable()
        ));
    }
}
