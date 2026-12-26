package mz.co.noamigo.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import mz.co.noamigo.domain.entity.Order;
import mz.co.noamigo.domain.enums.OrderStatus;
import mz.co.noamigo.repository.OrderRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/orders")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'GESTOR_ENCOMENDAS', 'GESTOR_ENTREGAS')")
public class OrderManagementController {

    private final OrderRepository orderRepository;

    public record OrderSummaryDto(
            UUID id,
            String orderNumber,
            String customerName,
            String customerPhone,
            String deliveryCity,
            OrderStatus status,
            BigDecimal totalMzn,
            Instant createdAt
    ) {}

    public record UpdateOrderStatusRequest(@NotNull OrderStatus status) {}

    @GetMapping
    public List<OrderSummaryDto> listOrders() {
        return orderRepository.findAll().stream()
                .map(o -> new OrderSummaryDto(
                        o.getId(),
                        o.getOrderNumber(),
                        o.getCustomerName(),
                        o.getCustomerPhone(),
                        o.getDeliveryCity(),
                        o.getStatus(),
                        o.getTotalMzn(),
                        o.getCreatedAt()
                ))
                .toList();
    }

    @PatchMapping("/{orderId}/status")
    public ResponseEntity<?> updateStatus(
            @PathVariable UUID orderId,
            @Valid @RequestBody UpdateOrderStatusRequest req
    ) {
        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null) {
            return ResponseEntity.notFound().build();
        }
        order.setStatus(req.status());
        orderRepository.save(order);
        return ResponseEntity.ok(Map.of(
                "orderNumber", order.getOrderNumber(),
                "status", order.getStatus()
        ));
    }
}
