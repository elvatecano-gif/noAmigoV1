package mz.co.noamigo.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import mz.co.noamigo.domain.entity.*;
import mz.co.noamigo.domain.enums.DeliveryType;
import mz.co.noamigo.domain.enums.OrderStatus;
import mz.co.noamigo.domain.enums.PaymentMethod;
import mz.co.noamigo.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final PromotionRepository promotionRepository;
    private final PaymentRepository paymentRepository;
    private final DeliveryRepository deliveryRepository;
    private final UserRepository userRepository;

    public record OrderItemInput(@NotBlank String productSku, @NotNull @Min(1) Integer quantity) {}

    public record CreateOrderRequest(
            @NotBlank String customerName,
            @NotBlank String customerPhone,
            String customerEmail,
            @NotBlank String deliveryCity,
            @NotBlank String deliveryNeighborhood,
            @NotBlank String deliveryAddress,
            @NotNull DeliveryType deliveryType,
            @NotNull PaymentMethod paymentMethod,
            String promoCode,
            @NotEmpty List<OrderItemInput> items
    ) {}

    @PostMapping
    @Transactional
    public ResponseEntity<?> createOrder(
            @Valid @RequestBody CreateOrderRequest req,
            org.springframework.security.core.Authentication auth
    ) {
        Order order = new Order();
        order.setOrderNumber("NA-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        if (auth != null && auth.isAuthenticated()) {
            userRepository.findByEmail(auth.getName()).ifPresent(order::setUser);
        }
        order.setCustomerName(req.customerName());
        order.setCustomerPhone(req.customerPhone());
        order.setCustomerEmail(req.customerEmail());
        order.setDeliveryCity(req.deliveryCity());
        order.setDeliveryNeighborhood(req.deliveryNeighborhood());
        order.setDeliveryAddress(req.deliveryAddress());
        order.setStatus(
                req.paymentMethod() == PaymentMethod.PAGAMENTO_ENTREGA
                        ? OrderStatus.AGUARDANDO_CONFIRMACAO
                        : OrderStatus.AGUARDANDO_PAGAMENTO
        );

        BigDecimal subtotal = BigDecimal.ZERO;
        for (OrderItemInput input : req.items()) {
            Product product = productRepository.findBySku(input.productSku()).orElse(null);
            if (product == null) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Produto não encontrado: " + input.productSku()));
            }
            BigDecimal lineTotal = product.getPriceMzn().multiply(BigDecimal.valueOf(input.quantity()));
            subtotal = subtotal.add(lineTotal);

            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setProduct(product);
            item.setProductName(product.getName());
            item.setQuantity(input.quantity());
            item.setUnitPriceMzn(product.getPriceMzn());
            item.setLineTotalMzn(lineTotal);
            order.getItems().add(item);
        }

        BigDecimal discount = BigDecimal.ZERO;
        if (req.promoCode() != null && !req.promoCode().isBlank()) {
            var promoOpt = promotionRepository.findByCodeIgnoreCaseAndActiveTrue(req.promoCode().trim());
            if (promoOpt.isPresent()) {
                discount = subtotal
                        .multiply(promoOpt.get().getDiscountPercent())
                        .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            }
        }

        BigDecimal deliveryFee = calculateDeliveryFee(req.deliveryCity(), req.deliveryType(), subtotal);
        BigDecimal total = subtotal.subtract(discount).add(deliveryFee).max(BigDecimal.ZERO);

        order.setSubtotalMzn(subtotal);
        order.setDiscountMzn(discount);
        order.setDeliveryFeeMzn(deliveryFee);
        order.setTotalMzn(total);
        Order savedOrder = orderRepository.save(order);

        Payment payment = new Payment();
        payment.setOrder(savedOrder);
        payment.setMethod(req.paymentMethod());
        payment.setAmountMzn(total);
        paymentRepository.save(payment);

        Delivery delivery = new Delivery();
        delivery.setOrder(savedOrder);
        delivery.setType(req.deliveryType());
        delivery.setTransportCostMzn(deliveryFee);
        deliveryRepository.save(delivery);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "orderNumber", savedOrder.getOrderNumber(),
                "status", savedOrder.getStatus(),
                "totalMzn", savedOrder.getTotalMzn(),
                "paymentMethod", req.paymentMethod()
        ));
    }

    @GetMapping("/{orderNumber}")
    public ResponseEntity<?> trackOrder(@PathVariable String orderNumber) {
        return orderRepository.findByOrderNumber(orderNumber)
                .map(o -> {
                    PaymentMethod method = paymentRepository.findFirstByOrderIdOrderByCreatedAtDesc(o.getId())
                            .map(Payment::getMethod)
                            .orElse(PaymentMethod.MPESA);
                    return ResponseEntity.ok(Map.of(
                            "orderNumber", o.getOrderNumber(),
                            "status", o.getStatus(),
                            "totalMzn", o.getTotalMzn(),
                            "deliveryCity", o.getDeliveryCity(),
                            "paymentMethod", method,
                            "createdAt", o.getCreatedAt()
                    ));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    private BigDecimal calculateDeliveryFee(String city, DeliveryType type, BigDecimal subtotal) {
        if (type == DeliveryType.PONTO_RECOLHA || subtotal.compareTo(new BigDecimal("5000")) >= 0) {
            return BigDecimal.ZERO;
        }
        if ("Matola".equalsIgnoreCase(city)) {
            return type == DeliveryType.PARCEIRO ? new BigDecimal("250") : new BigDecimal("200");
        }
        return type == DeliveryType.PARCEIRO ? new BigDecimal("200") : new BigDecimal("150");
    }
}
