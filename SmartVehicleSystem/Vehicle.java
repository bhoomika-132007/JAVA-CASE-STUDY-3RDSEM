public abstract class Vehicle {
    private String id;
    private String model;
    private String driver;
    private String status;
    private int batteryOrFuel;
    private int mileage;

    public Vehicle(String id, String model, String driver, String status, int batteryOrFuel, int mileage) {
        this.id = id;
        this.model = model;
        this.driver = driver;
        this.status = status;
        this.batteryOrFuel = batteryOrFuel;
        this.mileage = mileage;
    }

    // Polymorphic methods implemented by subclasses
    public abstract String getType();
    public abstract double calculateMaintenanceCost();

    // Getters and Setters
    public String getId() { return id; }
    public String getModel() { return model; }
    public String getDriver() { return driver; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getBatteryOrFuel() { return batteryOrFuel; }
    public int getMileage() { return mileage; }

    // Serialize object to JSON string
    public String toJson() {
        return String.format(
            "{\"id\":\"%s\",\"type\":\"%s\",\"model\":\"%s\",\"driver\":\"%s\",\"status\":\"%s\",\"energy\":%d,\"mileage\":%d,\"serviceCost\":%.2f}",
            escape(id), escape(getType()), escape(model), escape(driver), escape(status),
            batteryOrFuel, mileage, calculateMaintenanceCost()
        );
    }

    private String escape(String text) {
        return text == null ? "" : text.replace("\"", "\\\"");
    }
}