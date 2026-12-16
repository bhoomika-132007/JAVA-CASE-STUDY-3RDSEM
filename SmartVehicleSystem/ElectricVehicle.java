public class ElectricVehicle extends Vehicle {
    private int batteryHealth;

    public ElectricVehicle(String id, String model, String driver, String status, int batteryLevel, int mileage, int batteryHealth) {
        super(id, model, driver, status, batteryLevel, mileage);
        this.batteryHealth = batteryHealth;
    }

    @Override
    public String getType() {
        return "Electric Vehicle";
    }

    @Override
    public double calculateMaintenanceCost() {
        // Lower base maintenance cost for EVs + battery diagnostic fee
        return 120.0 + (getMileage() * 0.015) + ((100 - batteryHealth) * 5.0);
    }
}