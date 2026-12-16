import com.sun.net.httpserver.HttpServer;
import com.sun.net.httpserver.HttpExchange;
import java.io.*;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

// 1. OOP Inheritance & Polymorphism
abstract class Account {
    String id, name;
    double balance;
    Account(String id, String name, double balance) {
        this.id = id; this.name = name; this.balance = balance;
    }
    abstract String getType();
}

class SavingsAccount extends Account {
    SavingsAccount(String id, String name, double balance) { super(id, name, balance); }
    String getType() { return "SAVINGS"; }
}

class CurrentAccount extends Account {
    CurrentAccount(String id, String name, double balance) { super(id, name, balance); }
    String getType() { return "CURRENT"; }
}

// 2. Observer Pattern for Notifications
interface AlertObserver {
    void notifyUser(String status, String msg, List<String> feed);
}

class SmsObserver implements AlertObserver {
    public void notifyUser(String status, String msg, List<String> feed) {
        feed.add(0, "SMS [" + status + "]: " + msg);
    }
}

class EmailObserver implements AlertObserver {
    public void notifyUser(String status, String msg, List<String> feed) {
        if ("SUCCESS".equals(status)) {
            feed.add(0, "EMAIL RECEIPT: Digital slip generated -> " + msg);
        }
    }
}

public class BankApp {
    static Map<String, Account> accounts = new LinkedHashMap<>();
    static List<String> ledger = new ArrayList<>();
    static List<String> notifications = new ArrayList<>();
    static List<AlertObserver> observers = List.of(new SmsObserver(), new EmailObserver());

    public static void main(String[] args) throws Exception {
        accounts.put("SAV-101", new SavingsAccount("SAV-101", "Aarav (Savings)", 85000));
        accounts.put("CUR-202", new CurrentAccount("CUR-202", "TechNova (Current)", 240000));
        accounts.put("VAULT-999", new SavingsAccount("VAULT-999", "Goal Vault", 1500));

        HttpServer server = HttpServer.create(new InetSocketAddress(8080), 0);

        // Serve index.html
        server.createContext("/", ex -> {
            byte[] html = Files.readAllBytes(Path.of("index.html"));
            ex.getResponseHeaders().set("Content-Type", "text/html; charset=UTF-8");
            ex.sendResponseHeaders(200, html.length);
            ex.getResponseBody().write(html);
            ex.close();
        });

        // Return current balances, ledger, and alerts as JSON
        server.createContext("/state", ex -> sendJson(ex, buildStateJson()));

        // Process transfer
        server.createContext("/transfer", ex -> {
            String query = ex.getRequestURI().getQuery();
            Map<String, String> p = parseQuery(query);
            handleTransfer(p.get("from"), p.get("to"),
                    Double.parseDouble(p.get("amount")),
                    Boolean.parseBoolean(p.get("rollback")));
            sendJson(ex, buildStateJson());
        });

        server.start();
        System.out.println("FinPulse running at http://localhost:8080");
    }

    static synchronized void handleTransfer(String from, String to, double amt, boolean simulateRollback) {
        String time = LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss"));
        Account sender = accounts.get(from);
        Account receiver = accounts.get(to);

        if (from.equals(to) || amt <= 0) {
            emit(time, "BLOCKED", "Invalid transfer route or amount.");
            return;
        }
        // Fraud Guardrail Rule (> ₹50,000)
        if (amt > 50000) {
            emit(time, "BLOCKED", "Fraud Alert: ₹" + amt + " exceeds ₹50,000 limit.");
            return;
        }
        if (sender.balance < amt) {
            emit(time, "BLOCKED", "Insufficient balance in " + from);
            return;
        }

        // Atomic Debit + Rollback Demo
        double backupBalance = sender.balance;
        try {
            sender.balance -= amt;
            if (simulateRollback) throw new RuntimeException("Network Timeout");
            receiver.balance += amt;

            emit(time, "SUCCESS", "₹" + amt + " sent from " + from + " to " + to);

            // Smart Round-Up Savings Trigger
            double rem = amt % 100;
            if (rem > 0 && !"VAULT-999".equals(to)) {
                double spare = 100 - rem;
                if (sender.balance >= spare) {
                    sender.balance -= spare;
                    accounts.get("VAULT-999").balance += spare;
                    notifications.add(0, "SMART SAVE: Swept ₹" + spare + " spare change to VAULT-999");
                }
            }
        } catch (Exception e) {
            sender.balance = backupBalance; // Rollback!
            emit(time, "ROLLED_BACK", "Timeout occurred. ₹" + amt + " restored to " + from);
        }
    }

    static void emit(String time, String status, String msg) {
        ledger.add(0, time + " | [" + status + "] " + msg);
        for (AlertObserver obs : observers) obs.notifyUser(status, msg, notifications);
    }

    static String buildStateJson() {
        StringBuilder sb = new StringBuilder("{");
        sb.append("\"accounts\":[");
        int i = 0;
        for (Account a : accounts.values()) {
            if (i++ > 0) sb.append(",");
            sb.append(String.format("{\"id\":\"%s\",\"name\":\"%s\",\"type\":\"%s\",\"balance\":%.2f}",
                    a.id, a.name, a.getType(), a.balance));
        }
        sb.append("],\"ledger\":").append(toJsonArray(ledger));
        sb.append(",\"notifications\":").append(toJsonArray(notifications)).append("}");
        return sb.toString();
    }

    static String toJsonArray(List<String> list) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < list.size(); i++) {
            if (i > 0) sb.append(",");
            sb.append("\"").append(list.get(i).replace("\"", "'")).append("\"");
        }
        return sb.append("]").toString();
    }

    static Map<String, String> parseQuery(String q) {
        Map<String, String> map = new HashMap<>();
        if (q == null) return map;
        for (String pair : q.split("&")) {
            String[] kv = pair.split("=");
            if (kv.length == 2) map.put(kv[0], kv[1]);
        }
        return map;
    }

    static void sendJson(HttpExchange ex, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        ex.sendResponseHeaders(200, bytes.length);
        ex.getResponseBody().write(bytes);
        ex.close();
    }
}