package mz.co.noamigo.config;

import lombok.RequiredArgsConstructor;
import mz.co.noamigo.domain.entity.*;
import mz.co.noamigo.domain.enums.RoleName;
import mz.co.noamigo.repository.CategoryRepository;
import mz.co.noamigo.repository.ProductRepository;
import mz.co.noamigo.repository.PromotionRepository;
import mz.co.noamigo.repository.RoleRepository;
import mz.co.noamigo.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final PromotionRepository promotionRepository;

    @Override
    @Transactional
    public void run(String... args) {
        for (RoleName roleName : RoleName.values()) {
            roleRepository.findByName(roleName)
                    .orElseGet(() -> roleRepository.save(new Role(roleName)));
        }

        String adminEmail = "admin@noamigo.mz";
        if (!userRepository.existsByEmail(adminEmail)) {
            Role adminRole = roleRepository.findByName(RoleName.ROLE_ADMIN).orElseThrow();
            User admin = new User();
            admin.setFullName("Administrador noAmigo");
            admin.setEmail(adminEmail);
            admin.setPhone("+258840000000");
            admin.setPasswordHash(passwordEncoder.encode("Admin@NoAmigo2026!"));
            admin.setRoles(Set.of(adminRole));
            userRepository.save(admin);
        }

        if (categoryRepository.count() == 0) {
            categoryRepository.saveAll(List.of(
                    buildCat("Tecnologia e electrónica", "tecnologia", "Smartphone", 1),
                    buildCat("Moda e acessórios", "moda", "Shirt", 2),
                    buildCat("Beleza e cuidados pessoais", "beleza", "Sparkles", 3),
                    buildCat("Casa e decoração", "casa", "Home", 4),
                    buildCat("Escritório e material escolar", "escritorio", "Briefcase", 5),
                    buildCat("Desporto e lazer", "desporto", "Dumbbell", 6)
            ));
        }

        if (productRepository.count() <= 2) {
            Map<String, Category> cats = Map.of(
                    "tecnologia", categoryRepository.findBySlug("tecnologia").orElseThrow(),
                    "moda", categoryRepository.findBySlug("moda").orElseThrow(),
                    "beleza", categoryRepository.findBySlug("beleza").orElseThrow(),
                    "casa", categoryRepository.findBySlug("casa").orElseThrow(),
                    "escritorio", categoryRepository.findBySlug("escritorio").orElseThrow(),
                    "desporto", categoryRepository.findBySlug("desporto").orElseThrow()
            );

            List<Product> seeds = List.of(
                    buildProduct("Auscultadores Sem Fio ANC Pro", "auscultadores-sem-fio-anc-pro", "TEC-001",
                            "Cancelamento activo de ruído, até 30 horas de bateria e carregamento rápido USB-C. Ideal para trabalho, estudo e deslocações em Maputo.",
                            "2850.00", "3400.00", cats.get("tecnologia"), true, 1, "4.8", 42,
                            "/images/products/tec-001.jpg"),
                    buildProduct("Smartwatch Fit Pulse AMOLED", "smartwatch-fit-pulse-amoled", "TEC-002",
                            "Ecrã AMOLED de 1.43\", monitorização cardíaca, notificações WhatsApp e resistência à água IP68.",
                            "3600.00", "4200.00", cats.get("tecnologia"), true, 2, "4.7", 31,
                            "/images/products/tec-002.jpg"),
                    buildProduct("Power Bank 20.000mAh Carga Rápida", "power-bank-20000mah", "TEC-003",
                            "Carregamento rápido 22.5W com duas saídas USB-A e uma USB-C. Energia fiável para todo o dia.",
                            "1950.00", null, cats.get("tecnologia"), false, 1, "4.9", 58,
                            "/images/products/tec-003.jpg"),
                    buildProduct("Mochila Urbana Impermeável 15.6\"", "mochila-urbana-impermeavel", "MOD-001",
                            "Compartimento almofadado para portátil até 15.6\", porta USB externa e tecido resistente à chuva.",
                            "2200.00", "2650.00", cats.get("moda"), true, 2, "4.6", 27,
                            "/images/products/mod-001.jpg"),
                    buildProduct("Óculos de Sol Polarizados Clássicos", "oculos-sol-polarizados", "MOD-002",
                            "Protecção UV400 com lentes polarizadas e armação leve para o dia-a-dia.",
                            "950.00", null, cats.get("moda"), false, 1, "4.5", 19,
                            "/images/products/mod-002.jpg"),
                    buildProduct("Kit Skincare Hidratação Diária", "kit-skincare-hidratacao", "BEL-001",
                            "Gel de limpeza suave, sérum de vitamina C e creme hidratante com ácido hialurónico.",
                            "1850.00", "2200.00", cats.get("beleza"), true, 2, "4.9", 64,
                            "/images/products/bel-001.jpg"),
                    buildProduct("Secador de Cabelo Profissional Iónico", "secador-cabelo-ionico", "BEL-002",
                            "Motor potente de 2200W com tecnologia iónica anti-frizz e 3 níveis de temperatura.",
                            "2450.00", null, cats.get("beleza"), false, 2, "4.6", 15,
                            "/images/products/bel-002.jpg"),
                    buildProduct("Candeeiro de Mesa LED Minimalista", "candeeiro-mesa-led", "CAS-001",
                            "Luz regulável em 3 tonalidades com controlo táctil e bateria recarregável.",
                            "1450.00", null, cats.get("casa"), true, 2, "4.7", 22,
                            "/images/products/cas-001.jpg"),
                    buildProduct("Conjunto Organizadores de Cozinha (6 peças)", "conjunto-organizadores-cozinha", "CAS-002",
                            "Recipientes herméticos transparentes para cereais, café, açúcar e especiarias.",
                            "1650.00", "1990.00", cats.get("casa"), false, 3, "4.8", 36,
                            "/images/products/cas-002.jpg"),
                    buildProduct("Suporte Ergonómico em Alumínio para Portátil", "suporte-ergonomico-portatil", "ESC-001",
                            "Dobrável, leve e ajustável em 6 ângulos. Melhora a postura e a ventilação do computador.",
                            "1250.00", null, cats.get("escritorio"), true, 1, "4.8", 41,
                            "/images/products/esc-001.jpg"),
                    buildProduct("Kit Executivo Caderno A5 + Caneta Metálica", "kit-executivo-caderno-caneta", "ESC-002",
                            "Capa dura em pele sintética, 192 páginas pautadas de 100g e caneta recarregável.",
                            "750.00", null, cats.get("escritorio"), false, 1, "4.6", 18,
                            "/images/products/esc-002.jpg"),
                    buildProduct("Garrafa Térmica Inox 750ml + Tapete Fitness", "garrafa-termica-tapete-fitness", "DES-001",
                            "Mantém bebidas frias por 24h ou quentes por 12h. Acompanha tapete antiderrapante de 6mm.",
                            "1750.00", "2100.00", cats.get("desporto"), true, 2, "4.9", 29,
                            "/images/products/des-001.jpg")
            );

            for (Product p : seeds) {
                if (productRepository.findBySku(p.getSku()).isEmpty()) {
                    productRepository.save(p);
                }
            }
        }

        if (promotionRepository.findByCodeIgnoreCaseAndActiveTrue("NOAMIGO10").isEmpty()) {
            Promotion promo = new Promotion();
            promo.setCode("NOAMIGO10");
            promo.setDescription("Desconto de lançamento 10% em Maputo e Matola");
            promo.setDiscountPercent(new BigDecimal("10.00"));
            promo.setActive(true);
            promotionRepository.save(promo);
        }
    }

    private Category buildCat(String name, String slug, String icon, int order) {
        Category c = new Category();
        c.setName(name);
        c.setSlug(slug);
        c.setIconName(icon);
        c.setDisplayOrder(order);
        c.setActive(true);
        return c;
    }

    private Product buildProduct(
            String name, String slug, String sku, String description,
            String price, String compareAt, Category category,
            boolean featured, int deliveryDays, String rating, int reviews, String imageUrl
    ) {
        Product p = new Product();
        p.setName(name);
        p.setSlug(slug);
        p.setSku(sku);
        p.setDescription(description);
        p.setPriceMzn(new BigDecimal(price));
        if (compareAt != null) {
            p.setCompareAtPriceMzn(new BigDecimal(compareAt));
        }
        p.setCategory(category);
        p.setFeatured(featured);
        p.setEstimatedDeliveryDays(deliveryDays);
        p.setRatingAverage(new BigDecimal(rating));
        p.setReviewCount(reviews);

        ProductImage img = new ProductImage();
        img.setProduct(p);
        img.setUrl(imageUrl);
        img.setAltText(name);
        img.setDisplayOrder(0);
        img.setPrimary(true);
        p.getImages().add(img);
        return p;
    }
}
