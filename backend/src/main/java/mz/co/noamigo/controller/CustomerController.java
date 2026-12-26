package mz.co.noamigo.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import mz.co.noamigo.domain.entity.Address;
import mz.co.noamigo.domain.entity.Favorite;
import mz.co.noamigo.domain.entity.Product;
import mz.co.noamigo.domain.entity.User;
import mz.co.noamigo.repository.AddressRepository;
import mz.co.noamigo.repository.FavoriteRepository;
import mz.co.noamigo.repository.OrderRepository;
import mz.co.noamigo.repository.ProductRepository;
import mz.co.noamigo.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/customer")
@RequiredArgsConstructor
public class CustomerController {

    private final UserRepository userRepository;
    private final AddressRepository addressRepository;
    private final OrderRepository orderRepository;
    private final FavoriteRepository favoriteRepository;
    private final ProductRepository productRepository;

    public record CreateAddressRequest(
            @NotBlank String label,
            @NotBlank String city,
            @NotBlank String neighborhood,
            @NotBlank String streetDetails,
            String referencePoint,
            boolean isDefault
    ) {}

    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication auth) {
        User user = userRepository.findByEmail(auth.getName()).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(Map.of(
                "id", user.getId(),
                "fullName", user.getFullName(),
                "email", user.getEmail(),
                "phone", user.getPhone() != null ? user.getPhone() : ""
        ));
    }

    public record CustomerAddressDto(
            UUID id,
            String label,
            String city,
            String neighborhood,
            String streetDetails,
            String referencePoint,
            boolean isDefault
    ) {}

    public record CustomerOrderDto(
            UUID id,
            String orderNumber,
            String status,
            BigDecimal totalMzn,
            String deliveryCity,
            String deliveryNeighborhood,
            String deliveryAddress,
            Instant createdAt
    ) {}

    @GetMapping("/addresses")
    public List<CustomerAddressDto> listAddresses(Authentication auth) {
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();
        return addressRepository.findByUserIdOrderByIsDefaultDescCreatedAtDesc(user.getId()).stream()
                .map(a -> new CustomerAddressDto(
                        a.getId(),
                        a.getLabel(),
                        a.getCity(),
                        a.getNeighborhood(),
                        a.getStreetDetails(),
                        a.getReferencePoint(),
                        a.isDefault()
                ))
                .toList();
    }

    @PostMapping("/addresses")
    public ResponseEntity<CustomerAddressDto> createAddress(
            Authentication auth,
            @Valid @RequestBody CreateAddressRequest req
    ) {
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();
        Address address = new Address();
        address.setUser(user);
        address.setLabel(req.label());
        address.setCity(req.city());
        address.setNeighborhood(req.neighborhood());
        address.setStreetDetails(req.streetDetails());
        address.setReferencePoint(req.referencePoint());
        address.setDefault(req.isDefault());
        Address saved = addressRepository.save(address);
        return ResponseEntity.status(HttpStatus.CREATED).body(new CustomerAddressDto(
                saved.getId(),
                saved.getLabel(),
                saved.getCity(),
                saved.getNeighborhood(),
                saved.getStreetDetails(),
                saved.getReferencePoint(),
                saved.isDefault()
        ));
    }

    @GetMapping("/orders")
    public ResponseEntity<List<CustomerOrderDto>> myOrders(Authentication auth) {
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();
        var orders = orderRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(o -> new CustomerOrderDto(
                        o.getId(),
                        o.getOrderNumber(),
                        o.getStatus().name(),
                        o.getTotalMzn(),
                        o.getDeliveryCity(),
                        o.getDeliveryNeighborhood(),
                        o.getDeliveryAddress(),
                        o.getCreatedAt()
                ))
                .toList();
        return ResponseEntity.ok(orders);
    }

    @GetMapping("/favorites")
    public List<UUID> listFavorites(Authentication auth) {
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();
        return favoriteRepository.findByUserId(user.getId()).stream()
                .map(f -> f.getProduct().getId())
                .toList();
    }

    @PostMapping("/favorites/{productId}")
    public ResponseEntity<?> toggleFavorite(Authentication auth, @PathVariable UUID productId) {
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();
        var existing = favoriteRepository.findByUserIdAndProductId(user.getId(), productId);
        if (existing.isPresent()) {
            favoriteRepository.delete(existing.get());
            return ResponseEntity.ok(Map.of("favorited", false));
        }
        Product product = productRepository.findById(productId).orElse(null);
        if (product == null) {
            return ResponseEntity.notFound().build();
        }
        Favorite fav = new Favorite();
        fav.setUser(user);
        fav.setProduct(product);
        favoriteRepository.save(fav);
        return ResponseEntity.ok(Map.of("favorited", true));
    }
}
