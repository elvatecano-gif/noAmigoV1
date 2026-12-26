package mz.co.noamigo;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class NoAmigoApiIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void healthAndCatalogEndpointsReturnSeededData() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(6));

        mockMvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(12));
    }

    @Test
    void registerLoginAndGuestOrderFlow() throws Exception {
        String registerBody = """
                {
                  "fullName": "Ana Mondlane",
                  "email": "ana.teste@noamigo.co.mz",
                  "phone": "+258840001122",
                  "password": "Password123!"
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty());

        String orderBody = """
                {
                  "customerName": "Carlos Sitoe",
                  "customerPhone": "+258841234567",
                  "deliveryCity": "Maputo",
                  "deliveryNeighborhood": "Polana",
                  "deliveryAddress": "Av. Julius Nyerere 100",
                  "deliveryType": "PROPRIA",
                  "paymentMethod": "MPESA",
                  "promoCode": "NOAMIGO10",
                  "items": [
                    { "productSku": "TEC-001", "quantity": 1 }
                  ]
                }
                """;

        mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.orderNumber").isNotEmpty())
                .andExpect(jsonPath("$.status").value("AGUARDANDO_PAGAMENTO"))
                .andExpect(jsonPath("$.totalMzn").value(2715.0));

        mockMvc.perform(get("/api/admin/orders"))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanManageCategoriesAndEditProducts() throws Exception {
        String loginBody = """
                {
                  "email": "admin@noamigo.mz",
                  "password": "Admin@NoAmigo2026!"
                }
                """;

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode loginJson = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        String adminToken = loginJson.get("token").asText();

        String createCatBody = """
                {
                  "name": "Brinquedos",
                  "description": "Jogos e brinquedos",
                  "iconName": "Sparkles",
                  "displayOrder": 7
                }
                """;

        MvcResult catResult = mockMvc.perform(post("/api/admin/categories")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createCatBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("brinquedos"))
                .andReturn();

        String categoryId = objectMapper.readTree(catResult.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(patch("/api/admin/categories/" + categoryId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Brinquedos e Jogos\",\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Brinquedos e Jogos"))
                .andExpect(jsonPath("$.active").value(false));

        MvcResult productsResult = mockMvc.perform(get("/api/admin/products")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();

        String firstProductId = objectMapper.readTree(productsResult.getResponse().getContentAsString()).get(0).get("id").asText();

        mockMvc.perform(patch("/api/admin/products/" + firstProductId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"priceMzn\":2999.00,\"featured\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.priceMzn").value(2999.00))
                .andExpect(jsonPath("$.featured").value(true));

        MvcResult promoResult = mockMvc.perform(post("/api/admin/promotions")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"NATAL15\",\"description\":\"Campanha Natal\",\"discountPercent\":15.00,\"minOrderMzn\":500.00}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value("NATAL15"))
                .andReturn();

        String promoId = objectMapper.readTree(promoResult.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(patch("/api/admin/promotions/" + promoId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        MockMultipartFile imgFile = new MockMultipartFile(
                "file",
                "produto.png",
                "image/png",
                new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47}
        );

        MvcResult uploadResult = mockMvc.perform(multipart("/api/admin/uploads")
                        .file(imgFile)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").isNotEmpty())
                .andReturn();

        String uploadedUrl = objectMapper.readTree(uploadResult.getResponse().getContentAsString()).get("url").asText();
        mockMvc.perform(get(uploadedUrl))
                .andExpect(status().isOk());
    }
}
