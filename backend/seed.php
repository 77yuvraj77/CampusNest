<?php
declare(strict_types=1);
require __DIR__ . '/config.php';

$pdo->exec('SET FOREIGN_KEY_CHECKS=1');
$accounts = [
    ['CampusNest Admin','admin@campusnest.test','Admin@123','admin'],
    ['Demo Student','student@campusnest.test','Student@123','student'],
];
foreach ($accounts as [$name,$email,$password,$role]) {
    $stmt = $pdo->prepare('SELECT id FROM users WHERE email=?'); $stmt->execute([$email]);
    if (!$stmt->fetch()) {
        $insert = $pdo->prepare('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)');
        $insert->execute([$name,$email,password_hash($password,PASSWORD_DEFAULT),$role]);
    }
}
$count = (int)$pdo->query('SELECT COUNT(*) FROM properties')->fetchColumn();
if ($count === 0) {
    $rows = [
      ['Sunrise Girls PG','Lucknow','Gomti Nagar','Vijay Khand, Gomti Nagar, Lucknow','PG','Female',8500,5000,4,'Bright, secure accommodation close to coaching centres and local transport. Includes housekeeping and high-speed Wi-Fi.',['Wi-Fi','Meals','Laundry','Housekeeping','CCTV'], 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1200','Ananya Verma','9876543210',1],
      ['Campus Corner Boys Hostel','Lucknow','Aliganj','Sector K, Aliganj, Lucknow','Hostel','Male',6200,3000,8,'Budget-friendly shared hostel with study tables, common lounge and filtered drinking water.',['Wi-Fi','Study room','Water purifier','Power backup','CCTV'],'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=1200','Rohit Singh','9876543211',1],
      ['The Scholar House','Lucknow','Hazratganj','Mahatma Gandhi Marg, Hazratganj, Lucknow','Shared Room','Any',7200,4000,3,'A calm shared-living space with furnished rooms and easy access to bus routes and libraries.',['Wi-Fi','Furnished','Kitchen','Laundry'],'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1200','Meera Kapoor','9876543212',1],
      ['Green Nest Student Stay','Jaipur','Malviya Nagar','Calgiri Road, Malviya Nagar, Jaipur','PG','Any',7800,5000,5,'Comfortable student accommodation with furnished rooms, common dining and secure entry.',['Meals','Wi-Fi','CCTV','Housekeeping'],'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200','Karan Joshi','9876543213',0],
      ['Metro View Hostel','Delhi','Laxmi Nagar','Vikas Marg, Laxmi Nagar, Delhi','Hostel','Male',9000,6000,6,'Shared hostel accommodation near metro connectivity with dedicated study space.',['Wi-Fi','Study room','Power backup','Laundry'],'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=1200','Arjun Malhotra','9876543214',0],
      ['Orchid Girls Residence','Pune','Kothrud','Paud Road, Kothrud, Pune','PG','Female',11000,7000,2,'Managed residence with furnished rooms, meals and round-the-clock building security.',['Meals','Wi-Fi','CCTV','Laundry','Power backup'],'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1200','Nisha Patil','9876543215',0],
      ['City Scholars Shared Flat','Bengaluru','BTM Layout','2nd Stage, BTM Layout, Bengaluru','Shared Room','Any',9500,8000,2,'Shared apartment for students and early-career professionals with kitchen access.',['Kitchen','Wi-Fi','Furnished','Balcony'],'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=1200','Dev Nair','9876543216',0],
      ['Knowledge Park PG','Noida','Sector 62','Institutional Area, Sector 62, Noida','PG','Male',6800,4000,5,'Simple, clean rooms with meal plans and easy access to colleges in Sector 62.',['Meals','Wi-Fi','Housekeeping','CCTV'],'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1200','Amit Sharma','9876543217',0],
    ];
    $stmt = $pdo->prepare('INSERT INTO properties (title,city,locality,address,property_type,gender_policy,monthly_rent,deposit,available_beds,description,amenities,image_url,contact_name,contact_phone,featured) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
    foreach ($rows as $row) {
        $row[10] = json_encode($row[10]);
        $stmt->execute($row);
    }
}
echo "Seed complete.\nAdmin: admin@campusnest.test / Admin@123\nStudent: student@campusnest.test / Student@123\n";
