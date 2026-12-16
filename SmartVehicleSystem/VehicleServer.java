import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.*;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.stream.Collectors;

public class VehicleServer {
    // Thread-safe list acting as our in-memory database
    private static final List<Vehicle> fleet = new CopyOnWriteArrayList<>();

    public static void main(String[] args) throws IOException {
        // Seed initial vehicle data
        fleet.add(new ElectricVehicle("KA-01-EV-101", "Tata Nexon EV Max", "Arjun Rao", "ACTIVE", 86, 14200, 98));
        fleet.add(new CommercialTruck("KA-19-TR-404", "BharatBenz 2823R", "Suresh Naik", "ACTIVE", 72, 68400, 16.5));
        fleet.add(new ElectricVehicle("KA-05-EV-209", "Mahindra XUV400", "Priya Shetty", "MAINTENANCE", 41, 31900, 91));
        fleet.add(new CommercialTruck("KA-20-TR-882", "Ashok Leyland Ecomet", "Ramesh Kulkarni", "IDLE", 94, 45100, 12.0));

        int port = 8080;
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);

        // Route 1: Serve Frontend index.html
        server.createContext("/", exchange -> {
            if ("/".equals(exchange.getRequestURI().getPath())) {
                byte[] htmlBytes = Files.readAllBytes(Paths.get("index.html"));
                exchange.getResponseHeaders().set("Content-Type", "text/html; charset=UTF-8");
                exchange.sendResponseHeaders(200, htmlBytes.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(htmlBytes);
                }
            } else {
                exchange.sendResponseHeaders(404, -1);
            }
        });

        // Route 2: REST API (/api/vehicles) supporting GET, POST, PUT, DELETE
        server.createContext("/api/vehicles", VehicleServer::handleApiRequest);

        server.setExecutor(null);
        server.start();
        System.out.println("====================================================");
        System.out.println(" Smart Vehicle Management System (Java Backend)");
        System.out.println(" Server running at: http://localhost:" + port);
        System.out.println("====================================================");
    }

    private static void handleApiRequest(HttpExchange exchange) throws IOException {
        exchange.getResponseHeaders().add("Access-Control-Allow-Origin", "*");
        exchange.getResponseHeaders().add("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        exchange.getResponseHeaders().add("Access-Control-Allow-Headers", "Content-Type");

        String method = exchange.getRequestMethod();
        if ("OPTIONS".equalsIgnoreCase(method)) {
            exchange.sendResponseHeaders(204, -1);
            return;
        }

        if ("GET".equalsIgnoreCase(method)) {
            String jsonArray = "[" + fleet.stream().map(Vehicle::toJson).collect(Collectors.joining(",")) + "]";
            sendJson(exchange, 200, jsonArray);

        } else if ("POST".equalsIgnoreCase(method)) {
            String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            Map<String, String> data = parseSimpleJson(body);

            String id = data.getOrDefault("id", "KA-01-XX-" + (100 + new Random().nextInt(899)));
            String type = data.getOrDefault("type", "Electric Vehicle");
            String model = data.getOrDefault("model", "Generic Model");
            String driver = data.getOrDefault("driver", "Unassigned");
            String status = data.getOrDefault("status", "ACTIVE");
            int energy = Integer.parseInt(data.getOrDefault("energy", "85"));
            int mileage = Integer.parseInt(data.getOrDefault("mileage", "1000"));

            Vehicle v = type.equalsIgnoreCase("Commercial Truck")
                    ? new CommercialTruck(id, model, driver, status, energy, mileage, 15.0)
                    : new ElectricVehicle(id, model, driver, status, energy, mileage, 96);

            fleet.add(v);
            sendJson(exchange, 201, v.toJson());

        } else if ("PUT".equalsIgnoreCase(method)) {
            String query = exchange.getRequestURI().getQuery(); // e.g., id=KA-01-EV-101&status=ACTIVE
            Map<String, String> params = parseQuery(query);
            String id = params.get("id");
            String newStatus = params.get("status");

            for (Vehicle v : fleet) {
                if (v.getId().equalsIgnoreCase(id) && newStatus != null) {
                    v.setStatus(newStatus);
                    sendJson(exchange, 200, v.toJson());
                    return;
                }
            }
            sendJson(exchange, 404, "{\"error\":\"Vehicle not found\"}");

        } else if ("DELETE".equalsIgnoreCase(method)) {
            String query = exchange.getRequestURI().getQuery(); // e.g., id=KA-01-EV-101
            Map<String, String> params = parseQuery(query);
            String id = params.get("id");

            boolean removed = fleet.removeIf(v -> v.getId().equalsIgnoreCase(id));
            if (removed) {
                sendJson(exchange, 200, "{\"deleted\":true}");
            } else {
                sendJson(exchange, 404, "{\"error\":\"Vehicle not found\"}");
            }
        }
    }

    private static void sendJson(HttpExchange exchange, int code, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.sendResponseHeaders(code, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private static Map<String, String> parseSimpleJson(String json) {
        Map<String, String> map = new HashMap<>();
        String clean = json.trim().replaceAll("^\\{|\\}$", "");
        for (String pair : clean.split(",(?=(?:[^\"]*\"[^\"]*\")*[^\"]*$)")) {
            String[] kv = pair.split(":", 2);
            if (kv.length == 2) {
                String k = kv[0].trim().replaceAll("^\"|\"$", "");
                String v = kv[1].trim().replaceAll("^\"|\"$", "");
                map.put(k, v);
            }
        }
        return map;
    }

    private static Map<String, String> parseQuery(String query) {
        Map<String, String> map = new HashMap<>();
        if (query == null) return map;
        for (String param : query.split("&")) {
            String[] kv = param.split("=", 2);
            if (kv.length == 2) map.put(kv[0], kv[1]);
        }
        return map;
    }
}